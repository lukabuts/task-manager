<?php

namespace App\Support;

use App\Models\AppSetting;
use App\Models\User;

class AdminAccess
{
    public static function adminEmail(): string
    {
        $configured = strtolower(trim((string) config('services.admin.email', 'butskhrikidzeluka0@gmail.com')));
        return $configured !== '' ? $configured : 'butskhrikidzeluka0@gmail.com';
    }

    public static function isAdminEmail(?string $email): bool
    {
        if (!is_string($email) || trim($email) === '') {
            return false;
        }
        return hash_equals(self::adminEmail(), strtolower(trim($email)));
    }

    public static function isProviderAllowedForAdmin(string $provider): bool
    {
        $p = strtolower(trim($provider));
        if ($p === 'google') {
            return true;
        }
        if ($p === 'github') {
            $authControls = AppSetting::getValue('auth_controls');
            return (bool) ($authControls['allow_github_admin_login'] ?? true);
        }
        return false;
    }

    public static function matchesPinnedSubject(string $provider, string $subject): bool
    {
        $p = strtolower(trim($provider));
        if ($p === 'google') {
            $pinned = trim((string) config('services.admin.google_sub', ''));
            return $pinned === '' || hash_equals($pinned, $subject);
        }
        if ($p === 'github') {
            $pinned = trim((string) config('services.admin.github_id', ''));
            return $pinned === '' || hash_equals($pinned, $subject);
        }
        return false;
    }

    /**
     * Strictly verify that the authenticated Sanctum token was issued specifically
     * through Google or GitHub OAuth for the single allowlisted administrator.
     * Explicitly rejects wildcard ['*'] tokens.
     *
     * @return array{valid: bool, provider: ?string, subject: ?string, code: ?string, reason: ?string}
     */
    public static function validateAdminOAuthToken(?User $user): array
    {
        if (!$user) {
            return [
                'valid' => false,
                'provider' => null,
                'subject' => null,
                'code' => 'unauthorized',
                'reason' => 'Administrator authentication is required.',
            ];
        }

        if (!self::isAdminEmail($user->email)) {
            return [
                'valid' => false,
                'provider' => null,
                'subject' => null,
                'code' => 'admin_unauthorized',
                'reason' => 'This account is not on the single-admin allowlist.',
            ];
        }

        if ($user->isSuspended()) {
            return [
                'valid' => false,
                'provider' => null,
                'subject' => null,
                'code' => 'account_suspended',
                'reason' => 'This account is suspended.',
            ];
        }

        $token = $user->currentAccessToken();
        if (!$token) {
            return [
                'valid' => false,
                'provider' => null,
                'subject' => null,
                'code' => 'token_missing',
                'reason' => 'A valid OAuth-bound admin token is required.',
            ];
        }

        $abilities = is_array($token->abilities) ? $token->abilities : [];

        // Critical: Sanctum wildcard '*' passes tokenCan(), so explicitly reject it!
        if (in_array('*', $abilities, true) || !in_array('admin-oauth', $abilities, true)) {
            return [
                'valid' => false,
                'provider' => null,
                'subject' => null,
                'code' => 'admin_oauth_required',
                'reason' => 'Please sign in via Google or GitHub OAuth to access /admin.',
            ];
        }

        $provider = null;
        if (in_array('oauth:google', $abilities, true)) {
            $provider = 'google';
        } elseif (in_array('oauth:github', $abilities, true)) {
            $provider = 'github';
        }

        if (!$provider) {
            return [
                'valid' => false,
                'provider' => null,
                'subject' => null,
                'code' => 'provider_invalid',
                'reason' => 'Admin session is missing a verified OAuth provider claim.',
            ];
        }

        if (!self::isProviderAllowedForAdmin($provider)) {
            return [
                'valid' => false,
                'provider' => $provider,
                'subject' => null,
                'code' => 'provider_disabled',
                'reason' => 'GitHub admin sign-in is currently disabled in Security settings.',
            ];
        }

        $social = $user->socialAccounts()->where('provider', $provider)->first();
        if (!$social || !is_string($social->provider_id) || $social->provider_id === '') {
            return [
                'valid' => false,
                'provider' => $provider,
                'subject' => null,
                'code' => 'oauth_link_missing',
                'reason' => 'Linked OAuth identity was not found for this session.',
            ];
        }

        if (!self::matchesPinnedSubject($provider, $social->provider_id)) {
            return [
                'valid' => false,
                'provider' => $provider,
                'subject' => $social->provider_id,
                'code' => 'subject_mismatch',
                'reason' => 'OAuth account ID does not match the pinned administrator subject.',
            ];
        }

        return [
            'valid' => true,
            'provider' => $provider,
            'subject' => $social->provider_id,
            'code' => null,
            'reason' => null,
        ];
    }
}
