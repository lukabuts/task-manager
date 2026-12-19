<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Group extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'slug',
        'key',
        'description',
        'color',
        'icon',
        'owner_id',
        'task_counter',
        'is_archived',
    ];

    protected $casts = [
        'is_archived' => 'boolean',
        'task_counter' => 'integer',
    ];

    public function owner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'owner_id');
    }

    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'group_members')
            ->withPivot(['role', 'joined_at'])
            ->withTimestamps();
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class);
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(GroupInvitation::class);
    }

    public function labels(): HasMany
    {
        return $this->hasMany(Label::class);
    }

    public function memberRole(User $user): ?string
    {
        $member = $this->members()->where('users.id', $user->id)->first();
        return $member?->pivot?->role;
    }

    public function canManage(User $user): bool
    {
        $role = $this->memberRole($user);
        return in_array($role, ['owner', 'admin'], true);
    }

    public function canWriteTasks(User $user): bool
    {
        $role = $this->memberRole($user);
        return in_array($role, ['owner', 'admin', 'member'], true);
    }

    public function hasMember(User $user): bool
    {
        return $this->members()->where('users.id', $user->id)->exists();
    }
}
