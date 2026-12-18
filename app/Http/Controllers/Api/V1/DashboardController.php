<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\GroupInvitationResource;
use App\Http\Resources\GroupResource;
use App\Http\Resources\TaskResource;
use App\Http\Resources\UserResource;
use App\Models\Task;
use App\Models\TaskActivity;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $allTasks = Task::visibleTo($user)
            ->with(['group', 'assignee', 'user', 'labels'])
            ->withCount([
                'subtasks',
                'subtasks as completed_subtasks_count' => fn ($q) => $q->where('completed', true),
                'comments',
            ])
            ->latest('updated_at')
            ->get();

        $now = now()->startOfDay();
        $weekEnd = now()->addDays(7)->endOfDay();

        $statusBreakdown = [
            'backlog' => 0,
            'todo' => 0,
            'in_progress' => 0,
            'in_review' => 0,
            'done' => 0,
        ];

        $priorityBreakdown = [
            'low' => 0,
            'medium' => 0,
            'high' => 0,
            'urgent' => 0,
        ];

        $completed = 0;
        $overdue = 0;
        $dueSoon = 0;
        $inProgress = 0;

        foreach ($allTasks as $task) {
            $status = $task->status ?? ($task->completed ? 'done' : 'todo');
            if (isset($statusBreakdown[$status])) {
                $statusBreakdown[$status]++;
            }
            $priority = $task->priority ?? 'medium';
            if (isset($priorityBreakdown[$priority])) {
                $priorityBreakdown[$priority]++;
            }

            if ($status === 'done') {
                $completed++;
            } else {
                if (in_array($status, ['in_progress', 'in_review'], true)) {
                    $inProgress++;
                }
                if ($task->due_date) {
                    if ($task->due_date->lt($now)) {
                        $overdue++;
                    } elseif ($task->due_date->lte($weekEnd)) {
                        $dueSoon++;
                    }
                }
            }
        }

        $myAssigned = $allTasks
            ->filter(fn (Task $t) => $t->status !== 'done' && ($t->assignee_id === $user->id || ($t->group_id === null && $t->user_id === $user->id)))
            ->sortBy(fn (Task $t) => $t->due_date?->timestamp ?? PHP_INT_MAX)
            ->take(8)
            ->values();

        $overdueTasks = $allTasks
            ->filter(fn (Task $t) => $t->status !== 'done' && $t->due_date && $t->due_date->lt($now))
            ->sortBy(fn (Task $t) => $t->due_date->timestamp)
            ->take(6)
            ->values();

        $recentTasks = $allTasks->take(6)->values();

        $groups = $user->groups()
            ->where('is_archived', false)
            ->withCount([
                'members',
                'tasks',
                'tasks as done_tasks_count' => fn ($q) => $q->where('status', 'done'),
                'tasks as open_tasks_count' => fn ($q) => $q->where('status', '!=', 'done'),
            ])
            ->with(['members' => fn ($q) => $q->limit(5)])
            ->orderByDesc('updated_at')
            ->get();

        $pendingInvitations = $user->pendingInvitations()
            ->with(['group' => fn ($q) => $q->withCount('members'), 'inviter'])
            ->latest()
            ->get();

        $visibleTaskIds = $allTasks->pluck('id');
        $recentActivity = $visibleTaskIds->isEmpty()
            ? collect()
            : TaskActivity::whereIn('task_id', $visibleTaskIds)
                ->with(['user', 'task:id,name,group_id,task_number'])
                ->latest('created_at')
                ->limit(10)
                ->get()
                ->map(fn ($a) => [
                    'id' => $a->id,
                    'task_id' => $a->task_id,
                    'task_name' => $a->task?->name,
                    'action' => $a->action,
                    'meta' => $a->meta ?? [],
                    'user' => $a->user ? [
                        'id' => $a->user->id,
                        'name' => $a->user->name,
                        'photo' => $a->user->photo,
                    ] : null,
                    'created_at' => $a->created_at?->toISOString(),
                ]);

        $total = $allTasks->count();

        return response()->json([
            'user' => new UserResource($user),
            'stats' => [
                'total' => $total,
                'completed' => $completed,
                'in_progress' => $inProgress,
                'due_soon' => $dueSoon,
                'overdue' => $overdue,
                'pending' => max(0, $total - $completed),
                'completion_rate' => $total > 0 ? (int) round(($completed / $total) * 100) : 0,
            ],
            'status_breakdown' => $statusBreakdown,
            'priority_breakdown' => $priorityBreakdown,
            'assigned_to_me' => TaskResource::collection($myAssigned),
            'overdue_tasks' => TaskResource::collection($overdueTasks),
            'recent_tasks' => TaskResource::collection($recentTasks),
            'groups' => GroupResource::collection($groups),
            'pending_invitations' => GroupInvitationResource::collection($pendingInvitations),
            'recent_activity' => $recentActivity,
        ]);
    }
}
