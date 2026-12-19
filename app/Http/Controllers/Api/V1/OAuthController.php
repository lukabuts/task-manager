<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\AdminAuditLog;
use App\Models\AppSetting;
use App\Models\SocialAccount;
use App\Models\User;
use App\Models\UserConsent;
use App\Support\AdminAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class OAuthController extends Controller
{
    private const PROVIDERS = ['google', 'github'];

    private function isConfigured(string $provider): bool
    {
        return in_array($provider, self::PROVIDERS, true)
            && !empty(config("services.{$provider}.client_id"))
            && !empty(config("services.{$provider}.client_secret"));
    }

    public function providers(): JsonResponse
    {
        $authControls = AppSetting::getValue('auth_controls');
        return response()->json([
            'google' => $this->isConfigured('google'),
            'github' => $this->isConfigured('github'),
            'allow_github_admin_login' => (bool) ($authControls['allow_github_admin_login'] ?? true),
        ]);
    }

    public function redirectUrl(Request $request, string $provider): JsonResponse
    {
        if (!$this->isConfigured($provider)) {
            return response()->json([
                'code' => 'provider_unavailable',
                'message' => 'OAuth provider is not configured.',
            ], 503);
        }

        $validated = $request->validate([
            'state' => ['required', 'string', 'min:16', 'max:128'],
            'code_challenge' => ['nullable', 'string', 'max:128'],
        ]);

        $clientId = (string) config("services.{$provider}.client_id");
        $redirectUri = (string) config("services.{$provider}.redirect");

        if ($provider === 'google') {
            $params = [
                'client_id' => $clientId,
                'redirect_uri' => $redirectUri,
                'response_type' => 'code',
                'scope' => 'openid email profile',
                'state' => $validated['state'],
                'prompt' => 'select_account',
            ];

            if (!empty($validated['code_challenge'])) {
                $params['code_challenge'] = $validated['code_challenge'];
                $params['code_challenge_method'] = 'S256';
            }

            $url = 'https://accounts.google.com/o/oauth2/v2/auth?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
        } else {
            $params = [
                'client_id' => $clientId,
                'redirect_uri' => $redirectUri,
                'scope' => 'read:user user:email',
                'state' => $validated['state'],
            ];

            $url = 'https://github.com/login/oauth/authorize?' . http_build_query($params, '', '&', PHP_QUERY_RFC3986);
        }

        return response()->json(['url' => $url]);
    }

    public function callback(Request $request, string $provider): JsonResponse
    {
        if (!$this->isConfigured($provider)) {
            return response()->json([
                'code' => 'provider_unavailable',
                'message' => 'OAuth provider is not configured.',
            ], 503);
        }

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:2048'],
            'code_verifier' => ['nullable', 'string', 'max:256'],
            'locale' => ['sometimes', 'in:en,ka'],
            'intent' => ['sometimes', 'in:login,admin'],
            'legal_accepted' => ['sometimes', 'boolean'],
        ]);

        $intent = $validated['intent'] ?? 'login';

        $result = $this->exchangeCodeForProfile(
            $provider,
            $validated['code'],
            $validated['code_verifier'] ?? null
        );

        if (isset($result['error'])) {
            return response()->json([
                'code' => $result['error'],
                'message' => $result['message'],
            ], 422);
        }

        $profile = $result['profile'];
        $locale = $validated['locale'] ?? 'en';
        $isAdmin = AdminAccess::isAdminEmail($profile['email']);

        // Strict single-admin gate when authenticating via /admin
        if ($intent === 'admin' && !$isAdmin) {
            AdminAuditLog::record(
                $profile['email'],
                'auth.denied',
                'auth',
                $provider,
                'critical',
                [
                    'code' => 'admin_unauthorized',
                    'reason' => 'Non-admin account attempted to sign in to /admin',
                    'provider' => $provider,
                    'subject' => $profile['provider_id'],
                ],
                $request
            );

            return response()->json([
                'code' => 'admin_unauthorized',
                'message' => 'This account is not authorized to access /admin.',
            ], 403);
        }

        if ($isAdmin) {
            if (!AdminAccess::isProviderAllowedForAdmin($provider)) {
                AdminAuditLog::record(
                    $profile['email'],
                    'auth.denied',
                    'auth',
                    $provider,
                    'warning',
                    ['code' => 'provider_disabled', 'reason' => 'GitHub admin login is disabled', 'provider' => $provider],
                    $request
                );

                return response()->json([
                    'code' => 'provider_disabled',
                    'message' => 'GitHub admin sign-in is currently disabled in Security settings.',
                ], 403);
            }

            if ($provider === 'github' && empty($profile['primary_verified'])) {
                AdminAuditLog::record(
                    $profile['email'],
                    'auth.denied',
                    'auth',
                    $provider,
                    'warning',
                    ['code' => 'email_unverified', 'reason' => 'GitHub primary email is not verified', 'provider' => $provider],
                    $request
                );

                return response()->json([
                    'code' => 'email_unverified',
                    'message' => 'Admin GitHub account must use a primary verified email address.',
                ], 403);
            }

            if (!AdminAccess::matchesPinnedSubject($provider, $profile['provider_id'])) {
                AdminAuditLog::record(
                    $profile['email'],
                    'auth.denied',
                    'auth',
                    $provider,
                    'critical',
                    [
                        'code' => 'subject_mismatch',
                        'reason' => 'OAuth subject ID does not match pinned admin subject',
                        'provider' => $provider,
                        'subject' => $profile['provider_id'],
                    ],
                    $request
                );

                return response()->json([
                    'code' => 'subject_mismatch',
                    'message' => 'Account subject ID does not match the pinned administrator identity.',
                ], 403);
            }
        } else {
            // Check suspension or paused signups for regular users
            $existingUser = User::where('email', $profile['email'])->first();
            if ($existingUser && $existingUser->isSuspended()) {
                return response()->json([
                    'code' => 'account_suspended',
                    'message' => $existingUser->suspended_reason ?: 'Your account has been suspended by the administrator.',
                ], 403);
            }
            $publicSignups = AppSetting::getValue('public_signups');
            if (!$existingUser && empty($publicSignups['enabled'])) {
                return response()->json([
                    'code' => 'signups_disabled',
                    'message' => 'Public signups are currently paused by the administrator.',
                ], 403);
            }
        }

        $outcome = DB::transaction(function () use ($provider, $profile, $locale) {
            $social = SocialAccount::where('provider', $provider)
                ->where('provider_id', $profile['provider_id'])
                ->first();

            if ($social) {
                $social->update([
                    'provider_email' => $profile['email'],
                    'provider_name' => $profile['name'] !== '' ? $profile['name'] : $social->provider_name,
                    'provider_avatar' => $profile['avatar'],
                ]);

                $user = $social->user;
                if (!$user->photo && $profile['avatar']) {
                    $user->photo = $profile['avatar'];
                    $user->save();
                }

                return ['user' => $user, 'is_new' => false];
            }

            $user = User::where('email', $profile['email'])->first();

            if ($user) {
                if ($user->socialAccounts()->where('provider', $provider)->exists()) {
                    return [
                        'error' => 'provider_already_linked',
                        'message' => 'Another account for this provider is already connected.',
                        'status' => 409,
                    ];
                }

                SocialAccount::create([
                    'user_id' => $user->id,
                    'provider' => $provider,
                    'provider_id' => $profile['provider_id'],
                    'provider_email' => $profile['email'],
                    'provider_name' => $profile['name'] !== '' ? $profile['name'] : $user->name,
                    'provider_avatar' => $profile['avatar'],
                ]);

                $dirty = false;
                if (!$user->email_verified_at) {
                    $user->email_verified_at = now();
                    $dirty = true;
                }
                if (!$user->photo && $profile['avatar']) {
                    $user->photo = $profile['avatar'];
                    $dirty = true;
                }
                if ($dirty) {
                    $user->save();
                }

                return ['user' => $user, 'is_new' => false];
            }

            $displayName = $profile['name'] !== ''
                ? $profile['name']
                : Str::before($profile['email'], '@');

            $user = User::create([
                'name' => $displayName,
                'email' => $profile['email'],
                'password' => null,
                'email_verified_at' => now(),
                'locale' => $locale,
                'theme' => 'system',
                'photo' => $profile['avatar'],
            ]);

            SocialAccount::create([
                'user_id' => $user->id,
                'provider' => $provider,
                'provider_id' => $profile['provider_id'],
                'provider_email' => $profile['email'],
                'provider_name' => $displayName,
                'provider_avatar' => $profile['avatar'],
            ]);

            return ['user' => $user, 'is_new' => true];
        });

        if (isset($outcome['error'])) {
            return response()->json([
                'code' => $outcome['error'],
                'message' => $outcome['message'],
            ], $outcome['status'] ?? 422);
        }

        /** @var User $user */
        $user = $outcome['user'];
        if (!empty($outcome['is_new']) && !empty($validated['legal_accepted'])) {
            UserConsent::recordAcceptance($user, $request, 'oauth_register', $locale);
        }
        if ($isAdmin) {
            if ($user->password !== null) {
                $user->password = null;
                $user->save();
            }
            $token = $user->createToken("admin-{$provider}", ['admin-oauth', "oauth:{$provider}"])->plainTextToken;
            AdminAuditLog::record(
                $user->email,
                'auth.admin_login',
                'session',
                $provider,
                'info',
                ['provider' => $provider, 'subject' => $profile['provider_id'], 'intent' => $intent],
                $request
            );
        } else {
            $token = $user->createToken('web-session', ['user', "oauth:{$provider}"])->plainTextToken;
        }
        $user->load('socialAccounts');

        return response()->json([
            'token' => $token,
            'user' => new UserResource($user),
            'is_admin' => $isAdmin,
            'auth_provider' => $provider,
            'pending_invitations_count' => $user->pendingInvitations()->count(),
        ]);
    }

    public function link(Request $request, string $provider): JsonResponse
    {
        if (!$this->isConfigured($provider)) {
            return response()->json([
                'code' => 'provider_unavailable',
                'message' => 'OAuth provider is not configured.',
            ], 503);
        }

        $validated = $request->validate([
            'code' => ['required', 'string', 'max:2048'],
            'code_verifier' => ['nullable', 'string', 'max:256'],
        ]);

        $result = $this->exchangeCodeForProfile(
            $provider,
            $validated['code'],
            $validated['code_verifier'] ?? null
        );

        if (isset($result['error'])) {
            return response()->json([
                'code' => $result['error'],
                'message' => $result['message'],
            ], 422);
        }

        $profile = $result['profile'];
        $user = $request->user();

        $existingByProviderId = SocialAccount::where('provider', $provider)
            ->where('provider_id', $profile['provider_id'])
            ->first();

        if ($existingByProviderId && $existingByProviderId->user_id !== $user->id) {
            return response()->json([
                'code' => 'account_in_use',
                'message' => 'This account is already linked to another Organizer user.',
            ], 409);
        }

        $existingForUser = $user->socialAccounts()
            ->where('provider', $provider)
            ->first();

        if ($existingForUser && $existingForUser->provider_id !== $profile['provider_id']) {
            return response()->json([
                'code' => 'provider_already_linked',
                'message' => 'Another account for this provider is already connected.',
            ], 409);
        }

        SocialAccount::updateOrCreate(
            [
                'user_id' => $user->id,
                'provider' => $provider,
            ],
            [
                'provider_id' => $profile['provider_id'],
                'provider_email' => $profile['email'],
                'provider_name' => $profile['name'] !== '' ? $profile['name'] : $user->name,
                'provider_avatar' => $profile['avatar'],
            ]
        );

        if (!$user->photo && $profile['avatar']) {
            $user->photo = $profile['avatar'];
            $user->save();
        }

        $user->load('socialAccounts');

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    public function unlink(Request $request, string $provider): JsonResponse
    {
        $user = $request->user();

        if (
            !$user->hasPassword()
            && $user->socialAccounts()->where('provider', '!=', $provider)->count() === 0
        ) {
            return response()->json([
                'code' => 'last_auth_method',
                'message' => 'Set a password or connect another provider before disconnecting.',
            ], 422);
        }

        $user->socialAccounts()->where('provider', $provider)->delete();
        $user->load('socialAccounts');

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    /**
     * Exchange OAuth authorization code for verified normalized profile.
     *
     * @return array{profile: array{provider_id: string, email: string, name: string, avatar: ?string}}|array{error: string, message: string}
     */
    private function exchangeCodeForProfile(string $provider, string $code, ?string $codeVerifier): array
    {
        $clientId = (string) config("services.{$provider}.client_id");
        $clientSecret = (string) config("services.{$provider}.client_secret");
        $redirectUri = (string) config("services.{$provider}.redirect");

        try {
            if ($provider === 'google') {
                $tokenPayload = [
                    'client_id' => $clientId,
                    'client_secret' => $clientSecret,
                    'code' => $code,
                    'redirect_uri' => $redirectUri,
                    'grant_type' => 'authorization_code',
                ];

                if (!empty($codeVerifier)) {
                    $tokenPayload['code_verifier'] = $codeVerifier;
                }

                $tokenRes = Http::asForm()->timeout(12)->post('https://oauth2.googleapis.com/token', $tokenPayload);
                $accessToken = $tokenRes->json('access_token');

                if (!$tokenRes->successful() || empty($accessToken)) {
                    Log::warning('Google OAuth token exchange failed', [
                        'status' => $tokenRes->status(),
                        'error' => $tokenRes->json('error'),
                    ]);

                    return [
                        'error' => 'auth_failed',
                        'message' => 'Could not complete Google authentication.',
                    ];
                }

                $userRes = Http::withToken($accessToken)
                    ->timeout(12)
                    ->get('https://openidconnect.googleapis.com/v1/userinfo');

                if (!$userRes->successful()) {
                    Log::warning('Google OAuth userinfo failed', ['status' => $userRes->status()]);

                    return [
                        'error' => 'auth_failed',
                        'message' => 'Could not fetch Google profile.',
                    ];
                }

                $data = $userRes->json();
                $sub = (string) ($data['sub'] ?? '');
                $email = (string) ($data['email'] ?? '');
                $verified = ($data['email_verified'] ?? false) === true;

                if ($sub === '' || $email === '' || !$verified) {
                    return [
                        'error' => 'email_unverified',
                        'message' => 'Your Google account email must be verified.',
                    ];
                }

                return [
                    'profile' => [
                        'provider_id' => $sub,
                        'email' => Str::lower($email),
                        'name' => trim((string) ($data['name'] ?? '')),
                        'avatar' => isset($data['picture']) && is_string($data['picture']) ? $data['picture'] : null,
                        'primary_verified' => true,
                    ],
                ];
            }

            // GitHub
            $tokenRes = Http::acceptJson()
                ->asForm()
                ->timeout(12)
                ->post('https://github.com/login/oauth/access_token', [
                    'client_id' => $clientId,
                    'client_secret' => $clientSecret,
                    'code' => $code,
                    'redirect_uri' => $redirectUri,
                ]);

            $accessToken = $tokenRes->json('access_token');

            if (!$tokenRes->successful() || empty($accessToken) || $tokenRes->json('error')) {
                Log::warning('GitHub OAuth token exchange failed', [
                    'status' => $tokenRes->status(),
                    'error' => $tokenRes->json('error'),
                ]);

                return [
                    'error' => 'auth_failed',
                    'message' => 'Could not complete GitHub authentication.',
                ];
            }

            $ghHeaders = [
                'Accept' => 'application/vnd.github+json',
                'User-Agent' => 'Organizer-TaskManager',
            ];

            $userRes = Http::withToken($accessToken)
                ->withHeaders($ghHeaders)
                ->timeout(12)
                ->get('https://api.github.com/user');

            if (!$userRes->successful()) {
                Log::warning('GitHub OAuth user fetch failed', ['status' => $userRes->status()]);

                return [
                    'error' => 'auth_failed',
                    'message' => 'Could not fetch GitHub profile.',
                ];
            }

            $emailsRes = Http::withToken($accessToken)
                ->withHeaders($ghHeaders)
                ->timeout(12)
                ->get('https://api.github.com/user/emails');

            if (!$emailsRes->successful() || !is_array($emailsRes->json())) {
                Log::warning('GitHub OAuth emails fetch failed', ['status' => $emailsRes->status()]);

                return [
                    'error' => 'email_unverified',
                    'message' => 'Could not verify your GitHub email address.',
                ];
            }

            $emails = $emailsRes->json();
            $primaryVerified = null;
            $anyVerified = null;

            foreach ($emails as $entry) {
                if (!is_array($entry) || empty($entry['email']) || empty($entry['verified'])) {
                    continue;
                }
                if (!empty($entry['primary'])) {
                    $primaryVerified = (string) $entry['email'];
                    break;
                }
                if ($anyVerified === null) {
                    $anyVerified = (string) $entry['email'];
                }
            }

            $email = $primaryVerified ?? $anyVerified;
            $ghUser = $userRes->json();
            $ghId = (string) ($ghUser['id'] ?? '');

            if ($ghId === '' || empty($email)) {
                return [
                    'error' => 'email_unverified',
                    'message' => 'A verified email address is required on your GitHub account.',
                ];
            }

            $name = trim((string) (($ghUser['name'] ?? '') ?: ($ghUser['login'] ?? '')));

            return [
                'profile' => [
                    'provider_id' => $ghId,
                    'email' => Str::lower($email),
                    'name' => $name,
                    'avatar' => isset($ghUser['avatar_url']) && is_string($ghUser['avatar_url']) ? $ghUser['avatar_url'] : null,
                    'primary_verified' => $primaryVerified !== null,
                ],
            ];
        } catch (\Throwable $e) {
            Log::warning('OAuth exchange exception', [
                'provider' => $provider,
                'exception' => $e::class,
                'message' => $e->getMessage(),
            ]);

            return [
                'error' => 'auth_failed',
                'message' => 'Authentication provider request failed.',
            ];
        }
    }
}
