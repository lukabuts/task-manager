<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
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
        'terms_accepted_version',
        'privacy_acknowledged_version',
        'legal_accepted_at',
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
            'legal_accepted_at' => 'datetime',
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

    public function consents(): HasMany
    {
        return $this->hasMany(UserConsent::class);
    }

    public function hasAcceptedCurrentLegal(): bool
    {
        $termsVer = (string) config('legal.terms_version', '1.0.0');
        $privacyVer = (string) config('legal.privacy_version', '1.0.0');

        return $this->terms_accepted_version === $termsVer
            && $this->privacy_acknowledged_version === $privacyVer
            && $this->legal_accepted_at !== null;
    }

    public function legalStatus(): array
    {
        return [
            'accepted' => $this->hasAcceptedCurrentLegal(),
            'terms_version' => $this->terms_accepted_version,
            'privacy_version' => $this->privacy_acknowledged_version,
            'accepted_at' => $this->legal_accepted_at?->toISOString(),
            'current_terms_version' => (string) config('legal.terms_version', '1.0.0'),
            'current_privacy_version' => (string) config('legal.privacy_version', '1.0.0'),
            'current_cookies_version' => (string) config('legal.cookies_version', '1.0.0'),
            'current_data_protection_version' => (string) config('legal.data_protection_version', '1.0.0'),
            'effective_date' => (string) config('legal.effective_date', '2026-12-19'),
            'min_age' => (int) config('legal.min_age', 16),
        ];
    }

    public function purgePersonalDataAndDelete(): void
    {
        $photo = $this->photo;
        $email = Str::lower((string) $this->email);
        $userId = $this->id;

        DB::transaction(function () use ($userId, $email) {
            $this->tokens()->delete();
            DB::table('sessions')->where('user_id', $userId)->delete();
            DB::table('password_reset_tokens')->whereRaw('LOWER(email) = ?', [$email])->delete();
            GroupInvitation::whereRaw('LOWER(email) = ?', [$email])->delete();
            $this->delete();
        });

        if ($photo && str_starts_with($photo, '/storage/')) {
            Storage::disk('public')->delete(str_replace('/storage/', '', $photo));
        }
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
