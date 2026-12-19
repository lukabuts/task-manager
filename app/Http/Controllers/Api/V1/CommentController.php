<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Models\TaskActivity;
use App\Models\TaskComment;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommentController extends Controller
{
    public function store(Request $request, Task $task): JsonResponse
    {
        $user = $request->user();
        if (!$this->canAccess($user, $task)) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $validated = $request->validate([
            'body' => ['required', 'string', 'min:1', 'max:5000'],
        ]);

        $comment = $task->comments()->create([
            'user_id' => $user->id,
            'body' => trim($validated['body']),
        ]);

        TaskActivity::create([
            'task_id' => $task->id,
            'user_id' => $user->id,
            'action' => 'commented',
            'meta' => ['preview' => mb_substr($comment->body, 0, 80)],
            'created_at' => now(),
        ]);

        $comment->load('user');

        return response()->json([
            'comment' => [
                'id' => $comment->id,
                'task_id' => $comment->task_id,
                'user_id' => $comment->user_id,
                'body' => $comment->body,
                'user' => [
                    'id' => $comment->user->id,
                    'name' => $comment->user->name,
                    'email' => $comment->user->email,
                    'photo' => $comment->user->photo,
                ],
                'created_at' => $comment->created_at?->toISOString(),
                'updated_at' => $comment->updated_at?->toISOString(),
            ],
        ], 201);
    }

    public function destroy(Request $request, Task $task, TaskComment $comment): JsonResponse
    {
        $user = $request->user();
        if ($comment->task_id !== $task->id) {
            return response()->json(['message' => 'Not found.'], 404);
        }

        $isOwnerOrAdmin = $task->group_id ? ($task->group?->canManage($user) ?? false) : ($task->user_id === $user->id);
        if ($comment->user_id !== $user->id && !$isOwnerOrAdmin) {
            return response()->json(['message' => 'Forbidden.'], 403);
        }

        $comment->delete();

        return response()->json(['ok' => true]);
    }

    private function canAccess(User $user, Task $task): bool
    {
        if ($task->group_id === null) {
            return $task->user_id === $user->id;
        }
        return $task->group?->hasMember($user) ?? false;
    }
}
