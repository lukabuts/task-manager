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
            'is_admin' => \App\Support\AdminAccess::isAdminEmail($this->email),
            'suspended_at' => $this->suspended_at?->toISOString(),
            'has_password' => $this->when($this->relationLoaded('socialAccounts'), fn () => $this->hasPassword()),
            'social_accounts' => $this->when(
                $this->relationLoaded('socialAccounts'),
                fn () => $this->socialAccounts->map(fn ($acc) => [
                    'provider' => $acc->provider,
                    'email' => $acc->provider_email,
                    'name' => $acc->provider_name,
                    'avatar' => $acc->provider_avatar,
                    'connected_at' => $acc->created_at?->toISOString(),
                ])->values()->all()
            ),
            'legal' => $this->when(
                $this->relationLoaded('socialAccounts'),
                fn () => $this->legalStatus()
            ),
            'role' => $this->whenPivotLoaded('group_members', fn () => $this->pivot->role),
            'joined_at' => $this->whenPivotLoaded('group_members', fn () => $this->pivot->joined_at),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
