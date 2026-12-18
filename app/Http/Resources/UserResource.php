<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'locale' => $this->locale ?? 'en',
            'theme' => $this->theme ?? 'system',
            'preferences' => $this->resolvedPreferences(),
            'photo' => $this->photo,
            'role' => $this->whenPivotLoaded('group_members', fn () => $this->pivot->role),
            'joined_at' => $this->whenPivotLoaded('group_members', fn () => $this->pivot->joined_at),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
