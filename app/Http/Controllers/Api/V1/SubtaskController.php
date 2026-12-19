<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Models\TaskSubtask;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SubtaskController extends Controller
{
    public function store(Request $request, Task $task): JsonResponse
    {
        if (!$this->canWrite($request->user(), $task)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'min:1', 'max:200'],
        ]);

        $maxPos = $task->subtasks()->max('position');

        $subtask = $task->subtasks()->create([
            'title' => trim($validated['title']),
            'completed' => false,
            'position' => is_null($maxPos) ? 0 : $maxPos + 1,
        ]);

        return response()->json([
            'subtask' => [
                'id' => $subtask->id,
                'task_id' => $subtask->task_id,
                'title' => $subtask->title,
                'completed' => (bool) $subtask->completed,
                'position' => (int) $subtask->position,
                'assignee_id' => $subtask->assignee_id,
            ],
        ], 201);
    }

    public function update(Request $request, Task $task, TaskSubtask $subtask): JsonResponse
    {
        if ($subtask->task_id !== $task->id || !$this->canWrite($request->user(), $task)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'min:1', 'max:200'],
            'completed' => ['sometimes', 'boolean'],
            'position' => ['sometimes', 'integer', 'min:0'],
        ]);

        $subtask->update($validated);

        return response()->json([
            'subtask' => [
                'id' => $subtask->id,
                'task_id' => $subtask->task_id,
                'title' => $subtask->title,
                'completed' => (bool) $subtask->completed,
                'position' => (int) $subtask->position,
                'assignee_id' => $subtask->assignee_id,
            ],
        ]);
    }

    public function destroy(Request $request, Task $task, TaskSubtask $subtask): JsonResponse
    {
        if ($subtask->task_id !== $task->id || !$this->canWrite($request->user(), $task)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $subtask->delete();

        return response()->json(['ok' => true]);
    }

    private function canWrite(User $user, Task $task): bool
    {
        if ($task->group_id === null) {
            return $task->user_id === $user->id;
        }
        return $task->group?->canWriteTasks($user) ?? false;
    }
}
