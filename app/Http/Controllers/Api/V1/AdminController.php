<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\AdminAuditLog;
use App\Models\AppSetting;
use App\Models\Group;
use App\Models\GroupInvitation;
use App\Models\Task;
use App\Models\TaskComment;
use App\Models\TaskSubtask;
use App\Models\User;
use App\Support\AdminAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class AdminController extends Controller
{
    private function actor(Request $request): string
    {
        return $request->user()?->email ?? AdminAccess::adminEmail();
    }

    private function csvCell(mixed $value): string
    {
        $str = (string) ($value ?? '');
        if ($str !== '' && preg_match('/^[=+\-@\t\r]/', $str)) {
            $str = "'" . $str;
        }
        return '"' . str_replace('"', '""', $str) . '"';
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user()->load('socialAccounts');
        $token = $user->currentAccessToken();

        return response()->json([
            'admin' => new UserResource($user),
            'provider' => $request->attributes->get('admin_provider'),
            'provider_subject' => $request->attributes->get('admin_subject'),
            'token_id' => $token?->id,
            'app_status' => AppSetting::publicStatus(),
        ]);
    }

    public function overview(): JsonResponse
    {
        $now = now();
        $todayStart = $now->copy()->startOfDay();
        $sevenDaysAgo = $now->copy()->subDays(7);
        $yesterday = $now->copy()->subHours(24);
        $fourteenDaysAgo = $now->copy()->subDays(13)->startOfDay();

        $totalUsers = User::count();
        $suspendedUsers = User::whereNotNull('suspended_at')->count();
        $newUsers7d = User::where('created_at', '>=', $sevenDaysAgo)->count();
        $oauthUsers = DB::table('social_accounts')->distinct('user_id')->count('user_id');

        $totalGroups = Group::count();
        $archivedGroups = Group::where('is_archived', true)->count();

        $totalTasks = Task::count();
        $completedTasks = Task::where('status', 'done')->count();
        $inProgressTasks = Task::whereIn('status', ['in_progress', 'in_review'])->count();
        $overdueTasks = Task::where('status', '!=', 'done')
            ->whereNotNull('due_date')
            ->where('due_date', '<', $todayStart)
            ->count();

        $totalComments = TaskComment::count();
        $totalSubtasks = TaskSubtask::count();
        $pendingInvitations = GroupInvitation::where('status', 'pending')->count();
        $activeSessions = DB::table('personal_access_tokens')->count();
        $authDenials24h = AdminAuditLog::where('action', 'auth.denied')
            ->where('created_at', '>=', $yesterday)
            ->count();

        $statusRows = Task::select('status', DB::raw('COUNT(*) as cnt'))
            ->groupBy('status')
            ->pluck('cnt', 'status')
            ->all();

        $priorityRows = Task::select('priority', DB::raw('COUNT(*) as cnt'))
            ->groupBy('priority')
            ->pluck('cnt', 'priority')
            ->all();

        $statusBreakdown = [
            'backlog' => (int) ($statusRows['backlog'] ?? 0),
            'todo' => (int) ($statusRows['todo'] ?? 0),
            'in_progress' => (int) ($statusRows['in_progress'] ?? 0),
            'in_review' => (int) ($statusRows['in_review'] ?? 0),
            'done' => (int) ($statusRows['done'] ?? 0),
        ];

        $priorityBreakdown = [
            'urgent' => (int) ($priorityRows['urgent'] ?? 0),
            'high' => (int) ($priorityRows['high'] ?? 0),
            'medium' => (int) ($priorityRows['medium'] ?? 0),
            'low' => (int) ($priorityRows['low'] ?? 0),
        ];

        $createdSeries = Task::select(DB::raw('DATE(created_at) as d'), DB::raw('COUNT(*) as cnt'))
            ->where('created_at', '>=', $fourteenDaysAgo)
            ->groupBy('d')
            ->pluck('cnt', 'd')
            ->all();

        $completedSeries = Task::select(DB::raw('DATE(completed_at) as d'), DB::raw('COUNT(*) as cnt'))
            ->whereNotNull('completed_at')
            ->where('completed_at', '>=', $fourteenDaysAgo)
            ->groupBy('d')
            ->pluck('cnt', 'd')
            ->all();

        $usersSeries = User::select(DB::raw('DATE(created_at) as d'), DB::raw('COUNT(*) as cnt'))
            ->where('created_at', '>=', $fourteenDaysAgo)
            ->groupBy('d')
            ->pluck('cnt', 'd')
            ->all();

        $series14d = [];
        for ($i = 13; $i >= 0; $i--) {
            $day = $now->copy()->subDays($i);
            $key = $day->format('Y-m-d');
            $series14d[] = [
                'date' => $key,
                'label' => $day->format('M j'),
                'tasks_created' => (int) ($createdSeries[$key] ?? 0),
                'tasks_completed' => (int) ($completedSeries[$key] ?? 0),
                'users_joined' => (int) ($usersSeries[$key] ?? 0),
            ];
        }

        $topGroups = Group::with(['owner:id,name,email'])
            ->withCount([
                'members',
                'tasks',
                'tasks as done_tasks_count' => fn ($q) => $q->where('status', 'done'),
            ])
            ->orderByDesc('tasks_count')
            ->limit(5)
            ->get()
            ->map(fn (Group $g) => [
                'id' => $g->id,
                'name' => $g->name,
                'key' => $g->key,
                'color' => $g->color,
                'is_archived' => (bool) $g->is_archived,
                'owner_name' => $g->owner?->name,
                'members_count' => (int) $g->members_count,
                'tasks_count' => (int) $g->tasks_count,
                'done_tasks_count' => (int) $g->done_tasks_count,
            ]);

        $recentAudit = AdminAuditLog::orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(10)
            ->get()
            ->map(fn (AdminAuditLog $a) => [
                'id' => $a->id,
                'actor_email' => $a->actor_email,
                'action' => $a->action,
                'target_type' => $a->target_type,
                'target_id' => $a->target_id,
                'severity' => $a->severity,
                'metadata' => $a->metadata ?? [],
                'ip_address' => $a->ip_address,
                'created_at' => $a->created_at?->toISOString(),
            ]);

        return response()->json([
            'kpis' => [
                'total_users' => $totalUsers,
                'active_users' => max(0, $totalUsers - $suspendedUsers),
                'suspended_users' => $suspendedUsers,
                'new_users_7d' => $newUsers7d,
                'oauth_users' => $oauthUsers,
                'total_groups' => $totalGroups,
                'active_groups' => max(0, $totalGroups - $archivedGroups),
                'archived_groups' => $archivedGroups,
                'total_tasks' => $totalTasks,
                'completed_tasks' => $completedTasks,
                'in_progress_tasks' => $inProgressTasks,
                'overdue_tasks' => $overdueTasks,
                'completion_rate' => $totalTasks > 0 ? (int) round(($completedTasks / $totalTasks) * 100) : 0,
                'total_comments' => $totalComments,
                'total_subtasks' => $totalSubtasks,
                'pending_invitations' => $pendingInvitations,
                'active_sessions' => $activeSessions,
                'auth_denials_24h' => $authDenials24h,
            ],
            'series_14d' => $series14d,
            'status_breakdown' => $statusBreakdown,
            'priority_breakdown' => $priorityBreakdown,
            'top_groups' => $topGroups,
            'settings' => AppSetting::allSettings(),
            'recent_audit' => $recentAudit,
        ]);
    }

    // --- USERS ---
    public function users(Request $request): JsonResponse
    {
        $query = User::query()
            ->with(['socialAccounts'])
            ->withCount(['tasks', 'ownedGroups', 'groups', 'tokens']);

        if ($search = trim((string) $request->query('search', ''))) {
            $term = '%' . Str::lower($search) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(email) LIKE ?', [$term]);
            });
        }

        $status = (string) $request->query('status', '');
        if ($status === 'suspended') {
            $query->whereNotNull('suspended_at');
        } elseif ($status === 'active') {
            $query->whereNull('suspended_at');
        }

        $auth = (string) $request->query('auth', '');
        if ($auth === 'google' || $auth === 'github') {
            $query->whereHas('socialAccounts', fn ($q) => $q->where('provider', $auth));
        } elseif ($auth === 'password') {
            $query->whereNotNull('password');
        } elseif ($auth === 'oauth') {
            $query->whereHas('socialAccounts');
        }

        $sort = (string) $request->query('sort', 'created_desc');
        match ($sort) {
            'tasks_desc' => $query->orderByDesc('tasks_count'),
            'name_asc' => $query->orderBy('name'),
            default => $query->orderByDesc('created_at'),
        };

        $perPage = max(5, min(100, (int) $request->query('per_page', 50)));
        $paginator = $query->paginate($perPage);

        $items = $paginator->getCollection()->map(fn (User $u) => [
            'id' => $u->id,
            'name' => $u->name,
            'email' => $u->email,
            'photo' => $u->photo,
            'locale' => $u->locale ?? 'en',
            'is_admin' => AdminAccess::isAdminEmail($u->email),
            'has_password' => $u->hasPassword(),
            'providers' => $u->socialAccounts->pluck('provider')->values()->all(),
            'suspended_at' => $u->suspended_at?->toISOString(),
            'suspended_reason' => $u->suspended_reason,
            'email_verified_at' => $u->email_verified_at?->toISOString(),
            'tasks_count' => (int) $u->tasks_count,
            'groups_count' => (int) $u->groups_count,
            'owned_groups_count' => (int) $u->owned_groups_count,
            'tokens_count' => (int) $u->tokens_count,
            'created_at' => $u->created_at?->toISOString(),
        ]);

        return response()->json([
            'users' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function showUser(User $user): JsonResponse
    {
        $user->load(['socialAccounts', 'groups:id,name,key,slug,color,is_archived']);
        $recentTasks = Task::where('user_id', $user->id)
            ->orWhere('assignee_id', $user->id)
            ->with('group:id,name,key')
            ->latest('updated_at')
            ->limit(12)
            ->get()
            ->map(fn (Task $t) => [
                'id' => $t->id,
                'code' => $t->code,
                'name' => $t->name,
                'status' => $t->status,
                'priority' => $t->priority,
                'group_name' => $t->group?->name,
                'due_date' => $t->due_date?->format('Y-m-d'),
                'updated_at' => $t->updated_at?->toISOString(),
            ]);

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'photo' => $user->photo,
                'locale' => $user->locale ?? 'en',
                'is_admin' => AdminAccess::isAdminEmail($user->email),
                'has_password' => $user->hasPassword(),
                'suspended_at' => $user->suspended_at?->toISOString(),
                'suspended_reason' => $user->suspended_reason,
                'social_accounts' => $user->socialAccounts->map(fn ($s) => [
                    'provider' => $s->provider,
                    'email' => $s->provider_email,
                    'connected_at' => $s->created_at?->toISOString(),
                ])->values()->all(),
                'tokens_count' => $user->tokens()->count(),
                'legal' => $user->legalStatus(),
                'created_at' => $user->created_at?->toISOString(),
            ],
            'groups' => $user->groups->map(fn (Group $g) => [
                'id' => $g->id,
                'name' => $g->name,
                'key' => $g->key,
                'color' => $g->color,
                'role' => $g->pivot?->role,
                'is_archived' => (bool) $g->is_archived,
            ])->values()->all(),
            'recent_tasks' => $recentTasks,
        ]);
    }

    public function updateUser(Request $request, User $user): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'locale' => ['sometimes', 'in:en,ka'],
            'suspended' => ['sometimes', 'boolean'],
            'suspended_reason' => ['nullable', 'string', 'max:255'],
        ]);

        if (isset($validated['suspended']) && $validated['suspended'] && $user->isAdminAccount()) {
            return response()->json([
                'code' => 'admin_protected',
                'message' => 'Cannot suspend the administrator account.',
            ], 422);
        }

        if (isset($validated['name'])) {
            $user->name = $validated['name'];
        }
        if (isset($validated['locale'])) {
            $user->locale = $validated['locale'];
        }

        $action = 'user.updated';
        $severity = 'info';

        if (array_key_exists('suspended', $validated)) {
            if ($validated['suspended']) {
                $user->suspended_at = now();
                $user->suspended_reason = trim((string) ($validated['suspended_reason'] ?? '')) ?: 'Suspended by administrator';
                $user->tokens()->delete();
                $action = 'user.suspended';
                $severity = 'warning';
            } else {
                $user->suspended_at = null;
                $user->suspended_reason = null;
                $action = 'user.reactivated';
            }
        }

        $user->save();

        AdminAuditLog::record(
            $this->actor($request),
            $action,
            'user',
            (string) $user->id,
            $severity,
            [
                'email' => $user->email,
                'suspended' => $user->isSuspended(),
                'reason' => $user->suspended_reason,
            ],
            $request
        );

        return response()->json(['ok' => true, 'user' => new UserResource($user->load('socialAccounts'))]);
    }

    public function revokeUserTokens(Request $request, User $user): JsonResponse
    {
        $deleted = $user->tokens()->delete();
        AdminAuditLog::record(
            $this->actor($request),
            'user.tokens_revoked',
            'user',
            (string) $user->id,
            'warning',
            ['email' => $user->email, 'revoked_count' => $deleted],
            $request
        );

        return response()->json(['ok' => true, 'revoked_count' => $deleted]);
    }

    public function deleteUser(Request $request, User $user): JsonResponse
    {
        if ($user->isAdminAccount()) {
            return response()->json([
                'code' => 'admin_protected',
                'message' => 'Cannot delete the administrator account.',
            ], 422);
        }

        $email = $user->email;
        $id = $user->id;
        $user->purgePersonalDataAndDelete();

        AdminAuditLog::record(
            $this->actor($request),
            'user.deleted',
            'user',
            (string) $id,
            'critical',
            ['email' => $email],
            $request
        );

        return response()->json(['ok' => true]);
    }

    // --- TASKS ---
    private function buildTaskQuery(Request $request)
    {
        $query = Task::query()->with(['user:id,name,email', 'assignee:id,name,email', 'group:id,name,key,color']);

        if ($search = trim((string) $request->query('search', ''))) {
            $term = '%' . Str::lower($search) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(COALESCE(description, \'\')) LIKE ?', [$term]);
            });
        }

        $status = (string) $request->query('status', '');
        if (in_array($status, Task::STATUSES, true)) {
            $query->where('status', $status);
        }

        $priority = (string) $request->query('priority', '');
        if (in_array($priority, Task::PRIORITIES, true)) {
            $query->where('priority', $priority);
        }

        $groupId = (string) $request->query('group_id', '');
        if ($groupId === 'personal') {
            $query->whereNull('group_id');
        } elseif ($groupId !== '' && ctype_digit($groupId)) {
            $query->where('group_id', (int) $groupId);
        }

        $userId = (string) $request->query('user_id', '');
        if ($userId !== '' && ctype_digit($userId)) {
            $query->where(function ($q) use ($userId) {
                $q->where('user_id', (int) $userId)->orWhere('assignee_id', (int) $userId);
            });
        }

        if ($request->query('overdue') === 'true' || $request->query('overdue') === '1') {
            $query->where('status', '!=', 'done')
                ->whereNotNull('due_date')
                ->where('due_date', '<', now()->startOfDay());
        }

        $sort = (string) $request->query('sort', 'updated_desc');
        match ($sort) {
            'due_asc' => $query->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END, due_date ASC'),
            'priority' => $query->orderByRaw("CASE priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END"),
            'created_desc' => $query->orderByDesc('created_at'),
            default => $query->orderByDesc('updated_at'),
        };

        return $query;
    }

    public function tasks(Request $request): JsonResponse
    {
        $perPage = max(5, min(100, (int) $request->query('per_page', 50)));
        $paginator = $this->buildTaskQuery($request)->paginate($perPage);

        $items = $paginator->getCollection()->map(fn (Task $t) => [
            'id' => $t->id,
            'code' => $t->code,
            'name' => $t->name,
            'description' => $t->description ?? '',
            'status' => $t->status,
            'priority' => $t->priority,
            'due_date' => $t->due_date?->format('Y-m-d'),
            'completed_at' => $t->completed_at?->toISOString(),
            'group_id' => $t->group_id,
            'group_name' => $t->group?->name,
            'group_key' => $t->group?->key,
            'group_color' => $t->group?->color,
            'creator_name' => $t->user?->name,
            'creator_email' => $t->user?->email,
            'assignee_name' => $t->assignee?->name,
            'created_at' => $t->created_at?->toISOString(),
            'updated_at' => $t->updated_at?->toISOString(),
        ]);

        return response()->json([
            'tasks' => $items,
            'meta' => [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'total' => $paginator->total(),
            ],
        ]);
    }

    public function updateTask(Request $request, Task $task): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'status' => ['sometimes', 'in:' . implode(',', Task::STATUSES)],
            'priority' => ['sometimes', 'in:' . implode(',', Task::PRIORITIES)],
            'due_date' => ['sometimes', 'nullable', 'date'],
        ]);

        $prevStatus = $task->status;
        $task->fill($validated);

        if (isset($validated['status'])) {
            if ($validated['status'] === 'done') {
                $task->completed = true;
                if ($prevStatus !== 'done') {
                    $task->completed_at = now();
                }
            } else {
                $task->completed = false;
                $task->completed_at = null;
            }
        }

        $task->save();

        AdminAuditLog::record(
            $this->actor($request),
            'task.updated',
            'task',
            (string) $task->id,
            'info',
            ['name' => $task->name, 'status' => $task->status, 'priority' => $task->priority],
            $request
        );

        return response()->json(['ok' => true, 'id' => $task->id, 'status' => $task->status]);
    }

    public function bulkTasks(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1'],
            'ids.*' => ['integer'],
            'action' => ['required', 'in:status,priority,delete'],
            'value' => ['nullable', 'string'],
        ]);

        $ids = array_values(array_unique(array_map('intval', $validated['ids'])));
        $affected = 0;

        if ($validated['action'] === 'status') {
            if (!in_array($validated['value'], Task::STATUSES, true)) {
                return response()->json(['message' => 'Invalid status value.'], 422);
            }
            $isDone = $validated['value'] === 'done';
            $affected = Task::whereIn('id', $ids)->update([
                'status' => $validated['value'],
                'completed' => $isDone,
                'completed_at' => $isDone ? now() : null,
                'updated_at' => now(),
            ]);
            AdminAuditLog::record(
                $this->actor($request),
                'task.bulk_updated',
                'task',
                null,
                'info',
                ['field' => 'status', 'value' => $validated['value'], 'count' => $affected, 'ids' => $ids],
                $request
            );
        } elseif ($validated['action'] === 'priority') {
            if (!in_array($validated['value'], Task::PRIORITIES, true)) {
                return response()->json(['message' => 'Invalid priority value.'], 422);
            }
            $affected = Task::whereIn('id', $ids)->update([
                'priority' => $validated['value'],
                'updated_at' => now(),
            ]);
            AdminAuditLog::record(
                $this->actor($request),
                'task.bulk_updated',
                'task',
                null,
                'info',
                ['field' => 'priority', 'value' => $validated['value'], 'count' => $affected, 'ids' => $ids],
                $request
            );
        } elseif ($validated['action'] === 'delete') {
            $affected = Task::whereIn('id', $ids)->delete();
            AdminAuditLog::record(
                $this->actor($request),
                'task.bulk_deleted',
                'task',
                null,
                'warning',
                ['count' => $affected, 'ids' => $ids],
                $request
            );
        }

        return response()->json(['ok' => true, 'affected' => $affected]);
    }

    public function deleteTask(Request $request, Task $task): JsonResponse
    {
        $id = $task->id;
        $name = $task->name;
        $task->delete();

        AdminAuditLog::record(
            $this->actor($request),
            'task.deleted',
            'task',
            (string) $id,
            'warning',
            ['name' => $name],
            $request
        );

        return response()->json(['ok' => true]);
    }

    public function exportTasksCsv(Request $request): Response
    {
        $tasks = $this->buildTaskQuery($request)->limit(1000)->get();
        $header = ['ID', 'Code', 'Title', 'Status', 'Priority', 'Group', 'Creator', 'Assignee', 'Due Date', 'Completed At', 'Created At'];
        $lines = [implode(',', array_map([$this, 'csvCell'], $header))];

        foreach ($tasks as $t) {
            $lines[] = implode(',', array_map([$this, 'csvCell'], [
                $t->id,
                $t->code,
                $t->name,
                $t->status,
                $t->priority,
                $t->group?->name ?? 'Personal',
                $t->user?->email ?? '',
                $t->assignee?->email ?? '',
                $t->due_date?->format('Y-m-d') ?? '',
                $t->completed_at?->toISOString() ?? '',
                $t->created_at?->toISOString() ?? '',
            ]));
        }

        AdminAuditLog::record(
            $this->actor($request),
            'task.exported',
            'task',
            null,
            'info',
            ['count' => $tasks->count()],
            $request
        );

        return response(implode("\r\n", $lines), 200, [
            'Content-Type' => 'text/csv; charset=utf-8',
            'Content-Disposition' => 'attachment; filename="organizer-tasks.csv"',
        ]);
    }

    // --- GROUPS ---
    public function groups(Request $request): JsonResponse
    {
        $query = Group::query()
            ->with(['owner:id,name,email'])
            ->withCount([
                'members',
                'tasks',
                'tasks as done_tasks_count' => fn ($q) => $q->where('status', 'done'),
                'invitations as pending_invitations_count' => fn ($q) => $q->where('status', 'pending'),
            ]);

        if ($search = trim((string) $request->query('search', ''))) {
            $term = '%' . Str::lower($search) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(name) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(`key`) LIKE ?', [$term]);
            });
        }

        $status = (string) $request->query('status', '');
        if ($status === 'active') {
            $query->where('is_archived', false);
        } elseif ($status === 'archived') {
            $query->where('is_archived', true);
        }

        $groups = $query->orderBy('is_archived')->orderByDesc('updated_at')->get()->map(fn (Group $g) => [
            'id' => $g->id,
            'name' => $g->name,
            'slug' => $g->slug,
            'key' => $g->key,
            'description' => $g->description,
            'color' => $g->color,
            'is_archived' => (bool) $g->is_archived,
            'owner_name' => $g->owner?->name,
            'owner_email' => $g->owner?->email,
            'members_count' => (int) $g->members_count,
            'tasks_count' => (int) $g->tasks_count,
            'done_tasks_count' => (int) $g->done_tasks_count,
            'pending_invitations_count' => (int) $g->pending_invitations_count,
            'created_at' => $g->created_at?->toISOString(),
            'updated_at' => $g->updated_at?->toISOString(),
        ]);

        return response()->json(['groups' => $groups]);
    }

    public function updateGroup(Request $request, Group $group): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'description' => ['sometimes', 'nullable', 'string', 'max:500'],
            'is_archived' => ['sometimes', 'boolean'],
        ]);

        $wasArchived = (bool) $group->is_archived;
        $group->fill($validated);
        $group->save();

        $action = (isset($validated['is_archived']) && $validated['is_archived'] && !$wasArchived)
            ? 'group.archived'
            : 'group.updated';

        AdminAuditLog::record(
            $this->actor($request),
            $action,
            'group',
            (string) $group->id,
            'info',
            ['name' => $group->name, 'is_archived' => (bool) $group->is_archived],
            $request
        );

        return response()->json(['ok' => true]);
    }

    public function deleteGroup(Request $request, Group $group): JsonResponse
    {
        $id = $group->id;
        $name = $group->name;
        $tasksCount = $group->tasks()->count();
        $group->delete();

        AdminAuditLog::record(
            $this->actor($request),
            'group.deleted',
            'group',
            (string) $id,
            'critical',
            ['name' => $name, 'tasks_deleted' => $tasksCount],
            $request
        );

        return response()->json(['ok' => true]);
    }

    // --- SETTINGS & FEATURE FLAGS ---
    public function settings(): JsonResponse
    {
        return response()->json(['settings' => AppSetting::allSettings()]);
    }

    public function updateSetting(Request $request, string $key): JsonResponse
    {
        $current = AppSetting::getValue($key);
        $next = match ($key) {
            'maintenance_mode' => [
                'enabled' => $request->has('enabled') ? (bool) $request->boolean('enabled') : (bool) ($current['enabled'] ?? false),
                'message' => $request->has('message') && trim((string) $request->input('message')) !== ''
                    ? substr(trim((string) $request->input('message')), 0, 300)
                    : (string) ($current['message'] ?? AppSetting::DEFAULTS['maintenance_mode']['message']),
            ],
            'public_signups' => [
                'enabled' => $request->has('enabled') ? (bool) $request->boolean('enabled') : (bool) ($current['enabled'] ?? true),
            ],
            'announcement_banner' => [
                'enabled' => $request->has('enabled') ? (bool) $request->boolean('enabled') : (bool) ($current['enabled'] ?? false),
                'severity' => in_array((string) $request->input('severity', $current['severity'] ?? 'info'), ['info', 'warning', 'critical'], true)
                    ? (string) $request->input('severity', $current['severity'] ?? 'info')
                    : 'info',
                'text' => $request->has('text') ? substr(trim((string) $request->input('text')), 0, 280) : (string) ($current['text'] ?? ''),
            ],
            'task_limits' => [
                'max_tasks_per_user' => max(10, min(50000, (int) $request->input('max_tasks_per_user', $current['max_tasks_per_user'] ?? 500))),
                'max_groups_per_user' => max(1, min(500, (int) $request->input('max_groups_per_user', $current['max_groups_per_user'] ?? 25))),
            ],
            'auth_controls' => [
                'allow_github_admin_login' => $request->has('allow_github_admin_login')
                    ? (bool) $request->boolean('allow_github_admin_login')
                    : (bool) ($current['allow_github_admin_login'] ?? true),
            ],
            'feature_flags' => [
                'kanban_view' => $request->has('kanban_view') ? (bool) $request->boolean('kanban_view') : (bool) ($current['kanban_view'] ?? true),
                'calendar_view' => $request->has('calendar_view') ? (bool) $request->boolean('calendar_view') : (bool) ($current['calendar_view'] ?? true),
                'group_invitations' => $request->has('group_invitations') ? (bool) $request->boolean('group_invitations') : (bool) ($current['group_invitations'] ?? true),
                'public_oauth_google' => $request->has('public_oauth_google') ? (bool) $request->boolean('public_oauth_google') : (bool) ($current['public_oauth_google'] ?? true),
                'public_oauth_github' => $request->has('public_oauth_github') ? (bool) $request->boolean('public_oauth_github') : (bool) ($current['public_oauth_github'] ?? true),
            ],
            default => null,
        };

        if ($next === null) {
            return response()->json(['code' => 'invalid_setting', 'message' => "Unknown setting key \"{$key}\"."], 400);
        }

        AppSetting::putValue($key, $next, $request->user()?->id);

        AdminAuditLog::record(
            $this->actor($request),
            'settings.updated',
            'setting',
            $key,
            in_array($key, ['maintenance_mode', 'auth_controls'], true) ? 'warning' : 'info',
            $next,
            $request
        );

        return response()->json(['settings' => AppSetting::allSettings()]);
    }

    // --- SECURITY & ADMIN SESSIONS ---
    public function security(Request $request): JsonResponse
    {
        $user = $request->user();
        $currentToken = $user->currentAccessToken();
        $authControls = AppSetting::getValue('auth_controls');

        $adminTokens = $user->tokens()
            ->orderByDesc('last_used_at')
            ->orderByDesc('created_at')
            ->get()
            ->map(function ($t) use ($currentToken) {
                $abilities = is_array($t->abilities) ? $t->abilities : [];
                $provider = in_array('oauth:google', $abilities, true)
                    ? 'google'
                    : (in_array('oauth:github', $abilities, true) ? 'github' : 'legacy');
                return [
                    'id' => $t->id,
                    'name' => $t->name,
                    'provider' => $provider,
                    'is_admin_oauth' => in_array('admin-oauth', $abilities, true) && !in_array('*', $abilities, true),
                    'is_current' => $currentToken && $t->id === $currentToken->id,
                    'last_used_at' => $t->last_used_at?->toISOString(),
                    'created_at' => $t->created_at?->toISOString(),
                ];
            });

        $denied = AdminAuditLog::where('action', 'auth.denied')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(30)
            ->get()
            ->map(fn (AdminAuditLog $a) => [
                'id' => $a->id,
                'email' => $a->actor_email,
                'target' => $a->target_id,
                'severity' => $a->severity,
                'metadata' => $a->metadata ?? [],
                'ip_address' => $a->ip_address,
                'created_at' => $a->created_at?->toISOString(),
            ]);

        return response()->json([
            'policy' => [
                'admin_email' => AdminAccess::adminEmail(),
                'password_auth_disabled' => true,
                'admin_has_password' => $user->hasPassword(),
                'google_configured' => !empty(config('services.google.client_id')) && !empty(config('services.google.client_secret')),
                'github_configured' => !empty(config('services.github.client_id')) && !empty(config('services.github.client_secret')),
                'allow_github_admin_login' => (bool) ($authControls['allow_github_admin_login'] ?? true),
                'google_callback_url' => (string) config('services.google.redirect'),
                'github_callback_url' => (string) config('services.github.redirect'),
                'google_sub_pinned' => trim((string) config('services.admin.google_sub', '')) !== '',
                'github_id_pinned' => trim((string) config('services.admin.github_id', '')) !== '',
                'current_provider' => $request->attributes->get('admin_provider'),
                'current_subject' => $request->attributes->get('admin_subject'),
            ],
            'sessions' => $adminTokens,
            'total_user_tokens' => DB::table('personal_access_tokens')->count(),
            'denied_attempts' => $denied,
        ]);
    }

    public function revokeSession(Request $request, int $tokenId): JsonResponse
    {
        $deleted = $request->user()->tokens()->where('id', $tokenId)->delete();
        if (!$deleted) {
            return response()->json(['message' => 'Session not found.'], 404);
        }

        AdminAuditLog::record(
            $this->actor($request),
            'session.revoked',
            'token',
            (string) $tokenId,
            'warning',
            [],
            $request
        );

        return response()->json(['ok' => true]);
    }

    public function revokeOtherSessions(Request $request): JsonResponse
    {
        $currentId = $request->user()->currentAccessToken()?->id;
        $deleted = $request->user()->tokens()->where('id', '!=', $currentId)->delete();

        AdminAuditLog::record(
            $this->actor($request),
            'session.revoke_others',
            'token',
            null,
            'warning',
            ['revoked_count' => $deleted],
            $request
        );

        return response()->json(['ok' => true, 'revoked_count' => $deleted]);
    }

    // --- AUDIT LOGS ---
    private function buildAuditQuery(Request $request)
    {
        $query = AdminAuditLog::query();

        if ($search = trim((string) $request->query('search', ''))) {
            $term = '%' . Str::lower($search) . '%';
            $query->where(function ($q) use ($term) {
                $q->whereRaw('LOWER(actor_email) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(action) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(COALESCE(target_id, \'\')) LIKE ?', [$term])
                    ->orWhereRaw('LOWER(CAST(metadata AS CHAR)) LIKE ?', [$term]);
            });
        }

        if ($prefix = trim((string) $request->query('action', ''))) {
            $query->where('action', 'LIKE', $prefix . '%');
        }

        $severity = (string) $request->query('severity', '');
        if (in_array($severity, ['info', 'warning', 'critical'], true)) {
            $query->where('severity', $severity);
        }

        return $query->orderByDesc('created_at')->orderByDesc('id');
    }

    public function audit(Request $request): JsonResponse
    {
        $limit = max(1, min(200, (int) $request->query('limit', 60)));
        $offset = max(0, (int) $request->query('offset', 0));
        $base = $this->buildAuditQuery($request);
        $total = (clone $base)->count();
        $rows = $base->offset($offset)->limit($limit)->get()->map(fn (AdminAuditLog $a) => [
            'id' => $a->id,
            'actor_email' => $a->actor_email,
            'action' => $a->action,
            'target_type' => $a->target_type,
            'target_id' => $a->target_id,
            'severity' => $a->severity,
            'metadata' => $a->metadata ?? [],
            'ip_address' => $a->ip_address,
            'created_at' => $a->created_at?->toISOString(),
        ]);

        return response()->json(['total' => $total, 'logs' => $rows]);
    }

    public function exportAuditJson(Request $request): Response
    {
        $rows = $this->buildAuditQuery($request)->limit(500)->get();
        return response(
            json_encode(['exported_at' => now()->toISOString(), 'logs' => $rows], JSON_PRETTY_PRINT),
            200,
            [
                'Content-Type' => 'application/json',
                'Content-Disposition' => 'attachment; filename="organizer-audit-logs.json"',
            ]
        );
    }

    // --- SYSTEM HEALTH & BACKUP ---
    public function system(): JsonResponse
    {
        $dbName = (string) config('database.connections.mysql.database', '');
        $mysqlVersion = 'Unknown';
        $dbSizeBytes = 0;

        try {
            $verRow = DB::selectOne('SELECT VERSION() as v');
            $mysqlVersion = (string) ($verRow->v ?? 'Unknown');
            if ($dbName !== '') {
                $sizeRow = DB::selectOne(
                    'SELECT SUM(data_length + index_length) AS bytes FROM information_schema.TABLES WHERE table_schema = ?',
                    [$dbName]
                );
                $dbSizeBytes = (int) ($sizeRow->bytes ?? 0);
            }
        } catch (\Throwable) {
            // ignore in sqlite/testing
        }

        $diskFree = @disk_free_space(base_path()) ?: 0;
        $diskTotal = @disk_total_space(base_path()) ?: 0;

        return response()->json([
            'php_version' => PHP_VERSION,
            'laravel_version' => app()->version(),
            'mysql_version' => $mysqlVersion,
            'environment' => config('app.env'),
            'debug_mode' => (bool) config('app.debug'),
            'cache_driver' => config('cache.default'),
            'queue_driver' => config('queue.default'),
            'memory_usage_mb' => round(memory_get_usage(true) / 1024 / 1024, 1),
            'disk' => [
                'free_gb' => round($diskFree / 1024 / 1024 / 1024, 1),
                'total_gb' => round($diskTotal / 1024 / 1024 / 1024, 1),
            ],
            'database' => [
                'connection' => config('database.default'),
                'name' => $dbName,
                'size_mb' => round($dbSizeBytes / 1024 / 1024, 2),
                'tables' => [
                    'users' => User::count(),
                    'groups' => Group::count(),
                    'tasks' => Task::count(),
                    'comments' => TaskComment::count(),
                    'subtasks' => TaskSubtask::count(),
                    'invitations' => GroupInvitation::count(),
                    'social_accounts' => DB::table('social_accounts')->count(),
                    'active_tokens' => DB::table('personal_access_tokens')->count(),
                    'audit_logs' => AdminAuditLog::count(),
                ],
            ],
        ]);
    }

    public function backupJson(Request $request): Response
    {
        $snapshot = [
            'exported_at' => now()->toISOString(),
            'exported_by' => $this->actor($request),
            'note' => 'Passwords, remember tokens, and personal access token hashes are intentionally excluded.',
            'users' => User::all(['id', 'name', 'email', 'locale', 'theme', 'preferences', 'suspended_at', 'suspended_reason', 'email_verified_at', 'created_at', 'updated_at']),
            'groups' => Group::all(),
            'tasks' => Task::all(),
            'comments' => TaskComment::all(),
            'subtasks' => TaskSubtask::all(),
            'settings' => AppSetting::allSettings(),
        ];

        AdminAuditLog::record(
            $this->actor($request),
            'system.backup_exported',
            'database',
            null,
            'info',
            [
                'users' => count($snapshot['users']),
                'groups' => count($snapshot['groups']),
                'tasks' => count($snapshot['tasks']),
            ],
            $request
        );

        return response(
            json_encode($snapshot, JSON_PRETTY_PRINT),
            200,
            [
                'Content-Type' => 'application/json',
                'Content-Disposition' => 'attachment; filename="organizer-backup.json"',
            ]
        );
    }

    public function clearCache(Request $request): JsonResponse
    {
        Artisan::call('cache:clear');
        AdminAuditLog::record(
            $this->actor($request),
            'system.cache_cleared',
            'cache',
            null,
            'info',
            [],
            $request
        );

        return response()->json(['ok' => true, 'message' => 'Application cache cleared.']);
    }
}
