<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TaskResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $subtasksCount = $this->subtasks_count ?? ($this->relationLoaded('subtasks') ? $this->subtasks->count() : 0);
        $subtasksDoneCount = $this->completed_subtasks_count ?? ($this->relationLoaded('subtasks') ? $this->subtasks->where('completed', true)->count() : 0);

        return [
            'id' => $this->id,
            'code' => $this->code,
            'user_id' => $this->user_id,
            'group_id' => $this->group_id,
            'assignee_id' => $this->assignee_id,
            'name' => $this->name,
            'description' => $this->description ?? '',
            'status' => $this->status ?? ($this->completed ? 'done' : 'todo'),
            'priority' => $this->priority ?? 'medium',
            'position' => (int) ($this->position ?? 0),
            'task_number' => $this->task_number,
            'completed' => (bool) $this->completed,
            'completed_at' => $this->completed_at?->toISOString(),
            'due_date' => $this->due_date?->toISOString(),
            'start_date' => $this->start_date?->toISOString(),
            'estimated_minutes' => $this->estimated_minutes,
            'subtasks_count' => (int) $subtasksCount,
            'completed_subtasks_count' => (int) $subtasksDoneCount,
            'comments_count' => (int) ($this->comments_count ?? ($this->relationLoaded('comments') ? $this->comments->count() : 0)),
            'creator' => new UserResource($this->whenLoaded('user')),
            'assignee' => new UserResource($this->whenLoaded('assignee')),
            'group' => $this->whenLoaded('group', fn () => $this->group ? [
                'id' => $this->group->id,
                'name' => $this->group->name,
                'slug' => $this->group->slug,
                'key' => $this->group->key,
                'color' => $this->group->color,
                'icon' => $this->group->icon,
            ] : null),
            'labels' => LabelResource::collection($this->whenLoaded('labels')),
            'subtasks' => $this->whenLoaded('subtasks', fn () => $this->subtasks->map(fn ($s) => [
                'id' => $s->id,
                'task_id' => $s->task_id,
                'title' => $s->title,
                'completed' => (bool) $s->completed,
                'position' => (int) $s->position,
                'assignee_id' => $s->assignee_id,
            ])),
            'comments' => $this->whenLoaded('comments', fn () => $this->comments->map(fn ($c) => [
                'id' => $c->id,
                'task_id' => $c->task_id,
                'user_id' => $c->user_id,
                'body' => $c->body,
                'user' => $c->relationLoaded('user') && $c->user ? [
                    'id' => $c->user->id,
                    'name' => $c->user->name,
                    'email' => $c->user->email,
                    'photo' => $c->user->photo,
                ] : null,
                'created_at' => $c->created_at?->toISOString(),
                'updated_at' => $c->updated_at?->toISOString(),
            ])),
            'activities' => $this->whenLoaded('activities', fn () => $this->activities->map(fn ($a) => [
                'id' => $a->id,
                'action' => $a->action,
                'meta' => $a->meta ?? [],
                'user' => $a->relationLoaded('user') && $a->user ? [
                    'id' => $a->user->id,
                    'name' => $a->user->name,
                    'photo' => $a->user->photo,
                ] : null,
                'created_at' => $a->created_at?->toISOString(),
            ])),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
