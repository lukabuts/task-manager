<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    const TASK_LIMIT = 500;

    public const DEFAULT_PREFERENCES = [
        'palette' => 'amber',
        'custom_color' => '#4285F4',
        'surface_tint' => 'tinted',
        'font_family' => 'inter',
        'font_scale' => 'md',
        'radius' => 'default',
        'density' => 'comfortable',
    ];

    protected $fillable = [
        'name',
        'email',
        'password',
        'locale',
        'theme',
        'preferences',
        'photo',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'suspended_at' => 'datetime',
            'password' => 'hashed',
            'preferences' => 'array',
        ];
    }

    public function isSuspended(): bool
    {
        return $this->suspended_at !== null;
    }

    public function isAdminAccount(): bool
    {
        return \App\Support\AdminAccess::isAdminEmail($this->email);
    }

    public function resolvedPreferences(): array
    {
        return array_merge(
            self::DEFAULT_PREFERENCES,
            is_array($this->preferences) ? $this->preferences : []
        );
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function assignedTasks(): HasMany
    {
        return $this->hasMany(Task::class, 'assignee_id');
    }

    public function ownedGroups(): HasMany
    {
        return $this->hasMany(Group::class, 'owner_id');
    }

    public function groups(): BelongsToMany
    {
        return $this->belongsToMany(Group::class, 'group_members')
            ->withPivot(['role', 'joined_at'])
            ->withTimestamps();
    }

    public function labels(): HasMany
    {
        return $this->hasMany(Label::class);
    }

    public function socialAccounts(): HasMany
    {
        return $this->hasMany(SocialAccount::class);
    }

    public function hasPassword(): bool
    {
        return !empty($this->password);
    }

    public function pendingInvitations(): HasMany
    {
        return $this->hasMany(GroupInvitation::class, 'email', 'email')
            ->where('status', 'pending')
            ->where(function ($q) {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            });
    }
}
