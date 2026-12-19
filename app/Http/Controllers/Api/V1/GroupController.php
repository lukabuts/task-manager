<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\GroupInvitationResource;
use App\Http\Resources\GroupResource;
use App\Http\Resources\LabelResource;
use App\Http\Resources\TaskResource;
use App\Http\Resources\UserResource;
use App\Models\Group;
use App\Models\GroupInvitation;
use App\Models\Label;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class GroupController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $includeArchived = filter_var($request->query('archived', false), FILTER_VALIDATE_BOOLEAN);

        $groups = $user->groups()
            ->when(!$includeArchived, fn ($q) => $q->where('is_archived', false))
            ->withCount([
                'members',
                'tasks',
                'tasks as done_tasks_count' => fn ($q) => $q->where('status', 'done'),
                'tasks as open_tasks_count' => fn ($q) => $q->where('status', '!=', 'done'),
            ])
            ->with(['owner', 'members' => fn ($q) => $q->limit(6)])
            ->orderByDesc('updated_at')
            ->get();

        return response()->json([
            'groups' => GroupResource::collection($groups),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'key' => ['nullable', 'string', 'min:2', 'max:8', 'regex:/^[A-Za-z0-9]+$/'],
            'description' => ['nullable', 'string', 'max:1000'],
            'color' => ['nullable', 'string', 'max:20'],
            'icon' => ['nullable', 'string', 'max:40'],
        ]);

        $baseSlug = Str::slug($validated['name']) ?: 'group';
        $slug = $baseSlug;
        $counter = 1;
        while (Group::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . $counter++;
        }

        $key = !empty($validated['key'])
            ? strtoupper($validated['key'])
            : strtoupper(Str::substr(preg_replace('/[^A-Za-z0-9]/', '', Str::ascii($validated['name'])) ?: 'ORG', 0, 4));
        if (strlen($key) < 2) {
            $key = 'ORG';
        }

        $group = DB::transaction(function () use ($user, $validated, $slug, $key) {
            $group = Group::create([
                'name' => $validated['name'],
                'slug' => $slug,
                'key' => $key,
                'description' => $validated['description'] ?? null,
                'color' => $validated['color'] ?? '#F59E0B',
                'icon' => $validated['icon'] ?? 'folder',
                'owner_id' => $user->id,
            ]);

            $group->members()->attach($user->id, [
                'role' => 'owner',
                'joined_at' => now(),
            ]);

            // Create helpful starter labels
            $starterLabels = [
                ['name' => 'Feature', 'color' => '#3B82F6'],
                ['name' => 'Bug', 'color' => '#EF4444'],
                ['name' => 'Design', 'color' => '#A855F7'],
                ['name' => 'Docs', 'color' => '#10B981'],
            ];

            foreach ($starterLabels as $label) {
                Label::create([
                    'group_id' => $group->id,
                    'user_id' => $user->id,
                    'name' => $label['name'],
                    'color' => $label['color'],
                ]);
            }

            return $group;
        });

        $group->load(['owner', 'members', 'labels'])
            ->loadCount([
                'members',
                'tasks',
                'tasks as done_tasks_count' => fn ($q) => $q->where('status', 'done'),
                'tasks as open_tasks_count' => fn ($q) => $q->where('status', '!=', 'done'),
            ]);

        return response()->json([
            'group' => new GroupResource($group),
        ], 201);
    }

    public function show(Request $request, string $groupKey): JsonResponse
    {
        $user = $request->user();
        $group = $this->resolveGroup($groupKey);

        if (!$group || !$group->hasMember($user)) {
            return response()->json(['message' => 'Group not found.'], 404);
        }

        $group->load([
            'owner',
            'members' => fn ($q) => $q->orderByRaw("CASE group_members.role WHEN 'owner' THEN 1 WHEN 'admin' THEN 2 WHEN 'member' THEN 3 ELSE 4 END")->orderBy('users.name'),
            'labels' => fn ($q) => $q->orderBy('name'),
        ])->loadCount([
            'members',
            'tasks',
            'tasks as done_tasks_count' => fn ($q) => $q->where('status', 'done'),
            'tasks as open_tasks_count' => fn ($q) => $q->where('status', '!=', 'done'),
        ]);

        if ($group->canManage($user)) {
            $group->load([
                'invitations' => fn ($q) => $q->where('status', 'pending')->with('inviter')->latest(),
            ]);
        }

        $tasks = $group->tasks()
            ->with(['group', 'assignee', 'user', 'labels'])
            ->withCount([
                'subtasks',
                'subtasks as completed_subtasks_count' => fn ($q) => $q->where('completed', true),
                'comments',
            ])
            ->orderBy('position')
            ->orderByDesc('updated_at')
            ->get();

        return response()->json([
            'group' => new GroupResource($group),
            'tasks' => TaskResource::collection($tasks),
        ]);
    }

    public function update(Request $request, Group $group): JsonResponse
    {
        $user = $request->user();
        if (!$group->canManage($user)) {
            return response()->json(['message' => 'Only group owners or admins can update group settings.'], 403);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'min:2', 'max:80'],
            'key' => ['sometimes', 'required', 'string', 'min:2', 'max:8', 'regex:/^[A-Za-z0-9]+$/'],
            'description' => ['nullable', 'string', 'max:1000'],
            'color' => ['sometimes', 'string', 'max:20'],
            'icon' => ['sometimes', 'string', 'max:40'],
            'is_archived' => ['sometimes', 'boolean'],
        ]);

        if (isset($validated['key'])) {
            $validated['key'] = strtoupper($validated['key']);
        }

        $group->update($validated);
        $group->load(['owner', 'members', 'labels'])
            ->loadCount([
                'members',
                'tasks',
                'tasks as done_tasks_count' => fn ($q) => $q->where('status', 'done'),
                'tasks as open_tasks_count' => fn ($q) => $q->where('status', '!=', 'done'),
            ]);

        return response()->json([
            'group' => new GroupResource($group),
        ]);
    }

    public function destroy(Request $request, Group $group): JsonResponse
    {
        $user = $request->user();
        if ($group->memberRole($user) !== 'owner') {
            return response()->json(['message' => 'Only the group owner can delete this group.'], 403);
        }

        $group->delete();

        return response()->json(['ok' => true]);
    }

    public function invite(Request $request, Group $group): JsonResponse
    {
        $user = $request->user();
        if (!$group->canManage($user)) {
            return response()->json(['message' => 'Only owners or admins can invite members.'], 403);
        }

        $validated = $request->validate([
            'email' => ['required', 'string', 'email', 'max:255'],
            'role' => ['required', 'in:admin,member,viewer'],
            'direct_add' => ['sometimes', 'boolean'],
        ]);

        $email = Str::lower(trim($validated['email']));
        $existingUser = User::where('email', $email)->first();

        if ($existingUser && $group->hasMember($existingUser)) {
            return response()->json([
                'message' => 'This user is already a member of the group.',
            ], 422);
        }

        // Optional direct add if requested and user already exists
        if ($existingUser && !empty($validated['direct_add'])) {
            $group->members()->attach($existingUser->id, [
                'role' => $validated['role'],
                'joined_at' => now(),
            ]);

            $group->load('members');
            return response()->json([
                'added_directly' => true,
                'member' => new UserResource($group->members->firstWhere('id', $existingUser->id)),
            ], 201);
        }

        // Revoke previous pending invite for same email & group
        GroupInvitation::where('group_id', $group->id)
            ->where('email', $email)
            ->where('status', 'pending')
            ->update(['status' => 'revoked']);

        $invitation = GroupInvitation::create([
            'group_id' => $group->id,
            'invited_by' => $user->id,
            'email' => $email,
            'role' => $validated['role'],
            'token' => Str::random(48),
            'status' => 'pending',
            'expires_at' => now()->addDays(14),
        ]);

        $invitation->load(['group', 'inviter']);

        return response()->json([
            'added_directly' => false,
            'invitation' => new GroupInvitationResource($invitation),
        ], 201);
    }

    public function updateMemberRole(Request $request, Group $group, User $member): JsonResponse
    {
        $user = $request->user();
        if (!$group->canManage($user)) {
            return response()->json(['message' => 'Only owners or admins can update member roles.'], 403);
        }

        $targetRole = $group->memberRole($member);
        if (!$targetRole) {
            return response()->json(['message' => 'Member not found in group.'], 404);
        }

        if ($targetRole === 'owner') {
            return response()->json(['message' => 'Cannot change the owner role directly.'], 422);
        }

        $validated = $request->validate([
            'role' => ['required', 'in:admin,member,viewer'],
        ]);

        $group->members()->updateExistingPivot($member->id, [
            'role' => $validated['role'],
        ]);

        $updatedMember = $group->members()->where('users.id', $member->id)->first();

        return response()->json([
            'member' => new UserResource($updatedMember),
        ]);
    }

    public function removeMember(Request $request, Group $group, User $member): JsonResponse
    {
        $user = $request->user();
        $isSelf = $user->id === $member->id;

        if (!$isSelf && !$group->canManage($user)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        if ($group->memberRole($member) === 'owner') {
            return response()->json(['message' => 'The group owner cannot leave or be removed. Delete the group instead.'], 422);
        }

        $group->members()->detach($member->id);

        // Unassign tasks in this group previously assigned to removed member
        $group->tasks()->where('assignee_id', $member->id)->update(['assignee_id' => null]);

        return response()->json(['ok' => true]);
    }

    public function revokeInvitation(Request $request, Group $group, GroupInvitation $invitation): JsonResponse
    {
        $user = $request->user();
        if (!$group->canManage($user) || $invitation->group_id !== $group->id) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $invitation->update(['status' => 'revoked']);

        return response()->json(['ok' => true]);
    }

    public function storeLabel(Request $request, Group $group): JsonResponse
    {
        $user = $request->user();
        if (!$group->canWriteTasks($user)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:1', 'max:40'],
            'color' => ['required', 'string', 'max:20'],
        ]);

        $label = Label::create([
            'group_id' => $group->id,
            'user_id' => $user->id,
            'name' => trim($validated['name']),
            'color' => $validated['color'],
        ]);

        return response()->json([
            'label' => new LabelResource($label),
        ], 201);
    }

    public function destroyLabel(Request $request, Group $group, Label $label): JsonResponse
    {
        $user = $request->user();
        if (!$group->canManage($user) || $label->group_id !== $group->id) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $label->delete();

        return response()->json(['ok' => true]);
    }

    private function resolveGroup(string $groupKey): ?Group
    {
        if (ctype_digit($groupKey)) {
            return Group::find((int) $groupKey);
        }
        return Group::where('slug', $groupKey)->first();
    }
}
