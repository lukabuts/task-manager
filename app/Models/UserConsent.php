<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class UserConsent extends Model
{
    public $timestamps = false;

    protected $table = 'user_consents';

    protected $fillable = [
        'user_id',
        'document_type',
        'document_version',
        'action',
        'source',
        'locale',
        'ip_address',
        'user_agent',
        'created_at',
    ];

    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function recordAcceptance(
        User $user,
        Request $request,
        string $source = 'register',
        ?string $locale = null
    ): void {
        $now = now();
        $termsVer = (string) config('legal.terms_version', '1.0.0');
        $privacyVer = (string) config('legal.privacy_version', '1.0.0');
        $candidateLocale = $locale ?? $user->locale ?? 'en';
        $safeLocale = in_array($candidateLocale, ['en', 'ka'], true) ? $candidateLocale : 'en';
        $ip = AdminAuditLog::resolveClientIp($request);
        $userAgent = Str::limit((string) $request->userAgent(), 255, '');

        $records = [
            [
                'document_type' => 'terms_of_service',
                'document_version' => $termsVer,
                'action' => 'accepted',
            ],
            [
                'document_type' => 'privacy_notice',
                'document_version' => $privacyVer,
                'action' => 'acknowledged',
            ],
            [
                'document_type' => 'age_confirmation',
                'document_version' => $termsVer,
                'action' => 'accepted',
            ],
        ];

        foreach ($records as $entry) {
            static::create([
                'user_id' => $user->id,
                'document_type' => $entry['document_type'],
                'document_version' => $entry['document_version'],
                'action' => $entry['action'],
                'source' => $source,
                'locale' => $safeLocale,
                'ip_address' => $ip,
                'user_agent' => $userAgent !== '' ? $userAgent : null,
                'created_at' => $now,
            ]);
        }

        $user->terms_accepted_version = $termsVer;
        $user->privacy_acknowledged_version = $privacyVer;
        $user->legal_accepted_at = $now;
        $user->save();
    }
}
