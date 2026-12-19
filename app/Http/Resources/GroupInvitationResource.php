<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class GroupInvitationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'group_id' => $this->group_id,
            'email' => $this->email,
            'role' => $this->role,
            'token' => $this->token,
            'status' => $this->status,
            'expires_at' => $this->expires_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'group' => new GroupResource($this->whenLoaded('group')),
            'inviter' => new UserResource($this->whenLoaded('inviter')),
        ];
    }
}
