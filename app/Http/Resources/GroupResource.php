<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GroupResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $user = $request->user();
        $myRole = $this->whenPivotLoaded('group_members', fn () => $this->pivot->role);
        if ($myRole instanceof \Illuminate\Http\Resources\MissingValue && $user) {
            if ($this->relationLoaded('members')) {
                $member = $this->members->firstWhere('id', $user->id);
                $myRole = $member?->pivot?->role;
            } else {
                $myRole = $this->memberRole($user);
            }
        }

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'key' => $this->key,
            'description' => $this->description,
            'color' => $this->color,
            'icon' => $this->icon,
            'owner_id' => $this->owner_id,
            'is_archived' => (bool) $this->is_archived,
            'my_role' => $myRole,
            'members_count' => $this->whenCounted('members'),
            'tasks_count' => $this->whenCounted('tasks'),
            'done_tasks_count' => $this->when(isset($this->done_tasks_count), (int) $this->done_tasks_count),
            'open_tasks_count' => $this->when(isset($this->open_tasks_count), (int) $this->open_tasks_count),
            'owner' => new UserResource($this->whenLoaded('owner')),
            'members' => UserResource::collection($this->whenLoaded('members')),
            'labels' => LabelResource::collection($this->whenLoaded('labels')),
            'invitations' => GroupInvitationResource::collection($this->whenLoaded('invitations')),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
