<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AppSetting extends Model
{
    protected $table = 'app_settings';
    protected $primaryKey = 'key';
    public $incrementing = false;
    protected $keyType = 'string';

    protected $fillable = [
        'key',
        'value',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'value' => 'array',
        ];
    }

    public const DEFAULTS = [
        'maintenance_mode' => [
            'enabled' => false,
            'message' => 'Organizer is undergoing brief scheduled maintenance. We will be back shortly.',
        ],
        'public_signups' => [
            'enabled' => true,
        ],
        'announcement_banner' => [
            'enabled' => false,
            'severity' => 'info',
            'text' => '',
        ],
        'task_limits' => [
            'max_tasks_per_user' => 500,
            'max_groups_per_user' => 25,
        ],
        'auth_controls' => [
            'allow_github_admin_login' => true,
        ],
        'feature_flags' => [
            'kanban_view' => true,
            'calendar_view' => true,
            'group_invitations' => true,
            'public_oauth_google' => true,
            'public_oauth_github' => true,
        ],
    ];

    public static function getValue(string $key): array
    {
        $default = self::DEFAULTS[$key] ?? [];
        try {
            $row = static::find($key);
            if (!$row || !is_array($row->value)) {
                return $default;
            }
            return array_merge($default, $row->value);
        } catch (\Throwable) {
            return $default;
        }
    }

    public static function allSettings(): array
    {
        $result = self::DEFAULTS;
        try {
            $rows = static::all();
            foreach ($rows as $row) {
                if (array_key_exists($row->key, self::DEFAULTS) && is_array($row->value)) {
                    $result[$row->key] = array_merge(self::DEFAULTS[$row->key], $row->value);
                }
            }
        } catch (\Throwable) {
            // Fall back to defaults if table is unavailable during bootstrapping
        }
        return $result;
    }

    public static function putValue(string $key, array $value, ?int $userId = null): array
    {
        $merged = array_merge(self::DEFAULTS[$key] ?? [], $value);
        static::updateOrCreate(
            ['key' => $key],
            [
                'value' => $merged,
                'updated_by' => $userId,
            ]
        );
        return $merged;
    }

    public static function publicStatus(): array
    {
        $all = self::allSettings();
        return [
            'maintenance_mode' => $all['maintenance_mode'],
            'public_signups' => $all['public_signups'],
            'announcement_banner' => $all['announcement_banner'],
            'task_limits' => $all['task_limits'],
            'feature_flags' => $all['feature_flags'],
            'allow_github_admin_login' => (bool) ($all['auth_controls']['allow_github_admin_login'] ?? true),
        ];
    }
}
