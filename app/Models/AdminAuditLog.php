<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class AdminAuditLog extends Model
{
    public $timestamps = false;

    protected $table = 'admin_audit_logs';

    protected $fillable = [
        'actor_email',
        'action',
        'target_type',
        'target_id',
        'severity',
        'metadata',
        'ip_address',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
            'created_at' => 'datetime',
        ];
    }

    private static function isLoopbackIp(string $ip): bool
    {
        $clean = strtolower(trim($ip));
        return in_array($clean, ['127.0.0.1', '::1', '::ffff:127.0.0.1'], true);
    }

    public static function resolveClientIp(?Request $request): ?string
    {
        if (!$request) {
            return null;
        }

        $candidates = [];

        foreach (['CF-Connecting-IP', 'True-Client-IP'] as $header) {
            $value = $request->header($header);
            if (is_string($value) && trim($value) !== '') {
                $candidates[] = trim($value);
            }
        }

        $xff = $request->header('X-Forwarded-For');
        if (is_string($xff) && trim($xff) !== '') {
            foreach (explode(',', $xff) as $part) {
                $trimmed = trim($part);
                if ($trimmed !== '') {
                    $candidates[] = $trimmed;
                }
            }
        }

        $xRealIp = $request->header('X-Real-IP');
        if (is_string($xRealIp) && trim($xRealIp) !== '') {
            $candidates[] = trim($xRealIp);
        }

        foreach ($candidates as $candidate) {
            if (filter_var($candidate, FILTER_VALIDATE_IP) && !self::isLoopbackIp($candidate)) {
                return substr($candidate, 0, 64);
            }
        }

        $fallback = $request->ip();
        return $fallback ? substr($fallback, 0, 64) : null;
    }

    public static function record(
        string $actorEmail,
        string $action,
        string $targetType,
        ?string $targetId = null,
        string $severity = 'info',
        array $metadata = [],
        ?Request $request = null
    ): ?self {
        try {
            $ip = self::resolveClientIp($request);

            return static::create([
                'actor_email' => strtolower(trim($actorEmail)),
                'action' => $action,
                'target_type' => $targetType,
                'target_id' => $targetId,
                'severity' => in_array($severity, ['info', 'warning', 'critical'], true) ? $severity : 'info',
                'metadata' => $metadata,
                'ip_address' => $ip,
                'created_at' => now(),
            ]);
        } catch (\Throwable) {
            return null;
        }
    }
}
