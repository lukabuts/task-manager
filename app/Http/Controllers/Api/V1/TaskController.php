<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\LabelResource;
use App\Http\Resources\TaskResource;
use App\Models\Group;
use App\Models\Label;
use App\Models\Task;
use App\Models\TaskActivity;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TaskController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $scope = $request->query('scope', 'all');

        $query = Task::visibleTo($user)
            ->with(['group', 'assignee', 'user', 'labels'])
            ->withCount([
                'subtasks',
                'subtasks as completed_subtasks_count' => fn ($q) => $q->where('completed', true),
                'comments',
            ]);

        if ($scope === 'personal') {
            $query->whereNull('group_id')->where('user_id', $user->id);
        } elseif ($scope === 'assigned') {
            $query->where(function ($q) use ($user) {
                $q->where('assignee_id', $user->id)
                    ->orWhere(function ($personal) use ($user) {
                        $personal->whereNull('group_id')->where('user_id', $user->id);
                    });
            });
        } elseif ($scope === 'created') {
            $query->where('user_id', $user->id);
        }

        $query->filter($request->only([
            'completed',
            'notCompleted',
            'status',
            'priority',
            'priorities',
            'group_id',
            'assignee_id',
            'label_id',
            'due',
            'from',
            'to',
            'search',
        ]));

        $sort = $request->query('sort', 'position');
        match ($sort) {
            'due_asc' => $query->orderByRaw('due_date IS NULL, due_date ASC'),
            'due_desc' => $query->orderByRaw('due_date IS NULL, due_date DESC'),
            'priority' => $query->orderByRaw("CASE priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END"),
            'newest' => $query->latest(),
            'updated' => $query->latest('updated_at'),
            default => $query->orderBy('position')->latest('updated_at'),
        };

        $limit = min(max((int) $request->query('per_page', 150), 1), 300);
        $tasks = $query->limit($limit)->get();

        // Also return personal labels so task creator can use them in 1 request
        $personalLabels = Label::whereNull('group_id')
            ->where('user_id', $user->id)
            ->orderBy('name')
            ->get();

        return response()->json([
            'tasks' => TaskResource::collection($tasks),
            'total' => $tasks->count(),
            'personal_labels' => LabelResource::collection($personalLabels),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:1', 'max:160'],
            'description' => ['nullable', 'string', 'max:15000'],
            'status' => ['sometimes', 'in:backlog,todo,in_progress,in_review,done'],
            'priority' => ['sometimes', 'in:low,medium,high,urgent'],
            'due_date' => ['nullable', 'date'],
            'start_date' => ['nullable', 'date'],
            'estimated_minutes' => ['nullable', 'integer', 'min:1', 'max:100000'],
            'group_id' => ['nullable', 'integer', 'exists:groups,id'],
            'assignee_id' => ['nullable', 'integer', 'exists:users,id'],
            'label_ids' => ['sometimes', 'array'],
            'label_ids.*' => ['integer', 'exists:labels,id'],
            'subtasks' => ['sometimes', 'array'],
            'subtasks.*' => ['string', 'max:200'],
        ]);

        $group = null;
        if (!empty($validated['group_id'])) {
            $group = Group::find($validated['group_id']);
            if (!$group || !$group->canWriteTasks($user)) {
                return response()->json(['message' => 'You do not have permission to create tasks in this group.'], 403);
            }

            if (!empty($validated['assignee_id'])) {
                $assignee = User::find($validated['assignee_id']);
                if (!$assignee || !$group->hasMember($assignee)) {
                    return response()->json(['message' => 'Assignee must be a member of the group.'], 422);
                }
            }
        } else {
            // Personal task
            $validated['assignee_id'] = $user->id;
        }

        $status = $validated['status'] ?? 'todo';
        $completed = $status === 'done';

        $task = DB::transaction(function () use ($user, $group, $validated, $status, $completed) {
            $taskNumber = null;
            if ($group) {
                $group->increment('task_counter');
                $taskNumber = $group->fresh()->task_counter;
            }

            $maxPosition = Task::where('group_id', $group?->id)
                ->when(!$group, fn ($q) => $q->where('user_id', $user->id))
                ->where('status', $status)
                ->max('position');

            $task = Task::create([
                'user_id' => $user->id,
                'group_id' => $group?->id,
                'assignee_id' => $validated['assignee_id'] ?? null,
                'name' => trim($validated['name']),
                'description' => $validated['description'] ?? '',
                'status' => $status,
                'priority' => $validated['priority'] ?? 'medium',
                'position' => is_null($maxPosition) ? 0 : $maxPosition + 1,
                'task_number' => $taskNumber,
                'due_date' => $validated['due_date'] ?? null,
                'start_date' => $validated['start_date'] ?? null,
                'estimated_minutes' => $validated['estimated_minutes'] ?? null,
                'completed' => $completed,
                'completed_at' => $completed ? now() : null,
            ]);

            if (!empty($validated['label_ids'])) {
                $allowedLabelIds = Label::whereIn('id', $validated['label_ids'])
                    ->where(function ($q) use ($group, $user) {
                        if ($group) {
                            $q->where('group_id', $group->id);
                        } else {
                            $q->whereNull('group_id')->where('user_id', $user->id);
                        }
                    })
                    ->pluck('id');
                $task->labels()->sync($allowedLabelIds);
            }

            if (!empty($validated['subtasks'])) {
                foreach (array_values($validated['subtasks']) as $idx => $title) {
                    $clean = trim($title);
                    if ($clean !== '') {
                        $task->subtasks()->create([
                            'title' => $clean,
                            'completed' => false,
                            'position' => $idx,
                        ]);
                    }
                }
            }

            TaskActivity::create([
                'task_id' => $task->id,
                'user_id' => $user->id,
                'action' => 'created',
                'meta' => ['status' => $status, 'priority' => $task->priority],
                'created_at' => now(),
            ]);

            return $task;
        });

        $task->load(['group', 'assignee', 'user', 'labels', 'subtasks', 'comments.user', 'activities.user']);

        return response()->json([
            'task' => new TaskResource($task),
        ], 201);
    }

    public function show(Request $request, Task $task): JsonResponse
    {
        if (!$this->canViewTask($request->user(), $task)) {
            return response()->json(['message' => 'Task not found.'], 404);
        }

        $task->load([
            'group',
            'assignee',
            'user',
            'labels',
            'subtasks',
            'comments.user',
            'activities.user',
        ]);

        return response()->json([
            'task' => new TaskResource($task),
        ]);
    }

    public function update(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();
        if (!$this->canEditTask($user, $task)) {
            return response()->json(['message' => 'You do not have permission to edit this task.'], 403);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'min:1', 'max:160'],
            'description' => ['sometimes', 'nullable', 'string', 'max:15000'],
            'status' => ['sometimes', 'in:backlog,todo,in_progress,in_review,done'],
            'priority' => ['sometimes', 'in:low,medium,high,urgent'],
            'due_date' => ['sometimes', 'nullable', 'date'],
            'start_date' => ['sometimes', 'nullable', 'date'],
            'estimated_minutes' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:100000'],
            'assignee_id' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'position' => ['sometimes', 'integer', 'min:0'],
            'completed' => ['sometimes', 'boolean'],
            'label_ids' => ['sometimes', 'array'],
            'label_ids.*' => ['integer', 'exists:labels,id'],
        ]);

        if (array_key_exists('assignee_id', $validated) && $validated['assignee_id'] !== null && $task->group_id) {
            $group = $task->group;
            $assignee = User::find($validated['assignee_id']);
            if (!$group || !$assignee || !$group->hasMember($assignee)) {
                return response()->json(['message' => 'Assignee must be a member of the group.'], 422);
            }
        }

        $oldStatus = $task->status;
        $oldPriority = $task->priority;
        $oldAssignee = $task->assignee_id;

        // Sync completed <-> status
        if (array_key_exists('status', $validated)) {
            $validated['completed'] = $validated['status'] === 'done';
            $validated['completed_at'] = $validated['completed'] ? ($task->completed_at ?? now()) : null;
        } elseif (array_key_exists('completed', $validated)) {
            $validated['status'] = $validated['completed'] ? 'done' : ($task->status === 'done' ? 'todo' : $task->status);
            $validated['completed_at'] = $validated['completed'] ? now() : null;
        }

        $labelIds = $validated['label_ids'] ?? null;
        unset($validated['label_ids']);

        DB::transaction(function () use ($task, $user, $validated, $labelIds, $oldStatus, $oldPriority, $oldAssignee) {
            $task->update($validated);

            if ($labelIds !== null) {
                $allowed = Label::whereIn('id', $labelIds)
                    ->where(function ($q) use ($task, $user) {
                        if ($task->group_id) {
                            $q->where('group_id', $task->group_id);
                        } else {
                            $q->whereNull('group_id')->where('user_id', $user->id);
                        }
                    })
                    ->pluck('id');
                $task->labels()->sync($allowed);
            }

            if (isset($validated['status']) && $validated['status'] !== $oldStatus) {
                TaskActivity::create([
                    'task_id' => $task->id,
                    'user_id' => $user->id,
                    'action' => 'status_changed',
                    'meta' => ['from' => $oldStatus, 'to' => $validated['status']],
                    'created_at' => now(),
                ]);
            }

            if (isset($validated['priority']) && $validated['priority'] !== $oldPriority) {
                TaskActivity::create([
                    'task_id' => $task->id,
                    'user_id' => $user->id,
                    'action' => 'priority_changed',
                    'meta' => ['from' => $oldPriority, 'to' => $validated['priority']],
                    'created_at' => now(),
                ]);
            }

            if (array_key_exists('assignee_id', $validated) && $validated['assignee_id'] !== $oldAssignee) {
                $assigneeName = $validated['assignee_id'] ? User::find($validated['assignee_id'])?->name : null;
                TaskActivity::create([
                    'task_id' => $task->id,
                    'user_id' => $user->id,
                    'action' => 'assigned',
                    'meta' => ['assignee_id' => $validated['assignee_id'], 'assignee_name' => $assigneeName],
                    'created_at' => now(),
                ]);
            }
        });

        $task->load(['group', 'assignee', 'user', 'labels', 'subtasks', 'comments.user', 'activities.user']);

        return response()->json([
            'task' => new TaskResource($task),
        ]);
    }

    public function reorder(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'items' => ['required', 'array', 'min:1', 'max:200'],
            'items.*.id' => ['required', 'integer', 'exists:tasks,id'],
            'items.*.status' => ['required', 'in:backlog,todo,in_progress,in_review,done'],
            'items.*.position' => ['required', 'integer', 'min:0'],
        ]);

        $taskIds = collect($validated['items'])->pluck('id')->unique();
        $tasks = Task::with('group')->whereIn('id', $taskIds)->get()->keyBy('id');

        foreach ($tasks as $task) {
            if (!$this->canEditTask($user, $task)) {
                return response()->json(['message' => 'Forbidden for one or more tasks.'], 403);
            }
        }

        DB::transaction(function () use ($validated, $tasks, $user) {
            foreach ($validated['items'] as $item) {
                $task = $tasks->get($item['id']);
                if (!$task) {
                    continue;
                }
                $oldStatus = $task->status;
                $newStatus = $item['status'];
                $completed = $newStatus === 'done';

                $task->update([
                    'status' => $newStatus,
                    'position' => $item['position'],
                    'completed' => $completed,
                    'completed_at' => $completed ? ($task->completed_at ?? now()) : null,
                ]);

                if ($oldStatus !== $newStatus) {
                    TaskActivity::create([
                        'task_id' => $task->id,
                        'user_id' => $user->id,
                        'action' => 'status_changed',
                        'meta' => ['from' => $oldStatus, 'to' => $newStatus],
                        'created_at' => now(),
                    ]);
                }
            }
        });

        return response()->json(['ok' => true]);
    }

    public function bulk(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'task_ids' => ['required', 'array', 'min:1', 'max:100'],
            'task_ids.*' => ['integer', 'exists:tasks,id'],
            'action' => ['required', 'in:status,priority,assignee,delete'],
            'value' => ['nullable'],
        ]);

        $tasks = Task::with('group')->whereIn('id', $validated['task_ids'])->get();

        foreach ($tasks as $task) {
            if (!$this->canEditTask($user, $task)) {
                return response()->json(['message' => 'Forbidden for one or more tasks.'], 403);
            }
        }

        DB::transaction(function () use ($validated, $tasks, $user) {
            foreach ($tasks as $task) {
                if ($validated['action'] === 'delete') {
                    $task->delete();
                } elseif ($validated['action'] === 'status' && in_array($validated['value'], Task::STATUSES, true)) {
                    $old = $task->status;
                    $done = $validated['value'] === 'done';
                    $task->update([
                        'status' => $validated['value'],
                        'completed' => $done,
                        'completed_at' => $done ? now() : null,
                    ]);
                    if ($old !== $validated['value']) {
                        TaskActivity::create([
                            'task_id' => $task->id,
                            'user_id' => $user->id,
                            'action' => 'status_changed',
                            'meta' => ['from' => $old, 'to' => $validated['value']],
                            'created_at' => now(),
                        ]);
                    }
                } elseif ($validated['action'] === 'priority' && in_array($validated['value'], Task::PRIORITIES, true)) {
                    $task->update(['priority' => $validated['value']]);
                } elseif ($validated['action'] === 'assignee') {
                    $assigneeId = $validated['value'] ? (int) $validated['value'] : null;
                    if ($assigneeId && $task->group && !$task->group->members()->where('users.id', $assigneeId)->exists()) {
                        continue;
                    }
                    $task->update(['assignee_id' => $assigneeId]);
                }
            }
        });

        return response()->json(['ok' => true, 'affected' => $tasks->count()]);
    }

    public function destroy(Request $request, Task $task): JsonResponse
    {
        if (!$this->canEditTask($request->user(), $task)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $task->delete();

        return response()->json(['ok' => true]);
    }

    private function canViewTask(User $user, Task $task): bool
    {
        if ($task->group_id === null) {
            return $task->user_id === $user->id;
        }
        return $task->group?->hasMember($user) ?? false;
    }

    private function canEditTask(User $user, Task $task): bool
    {
        if ($task->group_id === null) {
            return $task->user_id === $user->id;
        }
        return $task->group?->canWriteTasks($user) ?? false;
    }
}
