<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\GroupResource;
use App\Http\Resources\UserResource;
use App\Models\AdminAuditLog;
use App\Models\AppSetting;
use App\Models\User;
use App\Models\UserConsent;
use App\Support\AdminAccess;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::defaults()],
            'locale' => ['sometimes', 'in:en,ka'],
            'accept_terms' => ['required', 'accepted'],
            'acknowledge_privacy' => ['required', 'accepted'],
        ], [
            'accept_terms.accepted' => 'You must agree to the Terms of Use and confirm you are at least 16 years old.',
            'acknowledge_privacy.accepted' => 'You must acknowledge the Privacy Notice before creating an account.',
        ]);

        if (AdminAccess::isAdminEmail($validated['email'])) {
            AdminAuditLog::record(
                $validated['email'],
                'auth.denied',
                'auth',
                'register',
                'critical',
                ['code' => 'admin_oauth_only', 'reason' => 'Attempted password registration using admin email'],
                $request
            );

            return response()->json([
                'code' => 'admin_oauth_only',
                'message' => 'This email is reserved for OAuth-only administrator login.',
            ], 403);
        }

        $publicSignups = AppSetting::getValue('public_signups');
        if (empty($publicSignups['enabled'])) {
            return response()->json([
                'code' => 'signups_disabled',
                'message' => 'Public registration is currently paused by the administrator.',
            ], 403);
        }

        $user = DB::transaction(function () use ($validated, $request) {
            $created = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => Hash::make($validated['password']),
                'locale' => $validated['locale'] ?? 'en',
                'theme' => 'system',
            ]);

            UserConsent::recordAcceptance(
                $created,
                $request,
                'register',
                $validated['locale'] ?? 'en'
            );

            return $created;
        });

        $token = $user->createToken('web-session', ['user'])->plainTextToken;
        $user->load('socialAccounts');

        return response()->json([
            'token' => $token,
            'user' => new UserResource($user),
            'pending_invitations_count' => $user->pendingInvitations()->count(),
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $normalizedEmail = Str::lower($validated['email']);
        if (AdminAccess::isAdminEmail($normalizedEmail)) {
            AdminAuditLog::record(
                $normalizedEmail,
                'auth.denied',
                'auth',
                'password',
                'warning',
                ['code' => 'admin_oauth_only', 'reason' => 'Blocked password login attempt for admin email'],
                $request
            );

            return response()->json([
                'code' => 'admin_oauth_only',
                'message' => 'Administrator account can only sign in with Google or GitHub OAuth.',
            ], 403);
        }

        $throttleKey = Str::transliterate($normalizedEmail . '|' . $request->ip());

        if (RateLimiter::tooManyAttempts($throttleKey, 5)) {
            $seconds = RateLimiter::availableIn($throttleKey);
            Log::warning('TaskManager API login throttled', [
                'ip' => $request->ip(),
                'email' => $validated['email'],
            ]);

            throw ValidationException::withMessages([
                'email' => [trans('auth.throttle', ['seconds' => $seconds, 'minutes' => ceil($seconds / 60)])],
            ]);
        }

        $user = User::where('email', $normalizedEmail)->first();

        if (!$user || !$user->password || !Hash::check($validated['password'], $user->password)) {
            RateLimiter::hit($throttleKey);
            Log::warning('TaskManager API failed login', [
                'ip' => $request->ip(),
                'email' => $validated['email'],
            ]);

            throw ValidationException::withMessages([
                'email' => [trans('auth.failed')],
            ]);
        }

        if ($user->isSuspended()) {
            return response()->json([
                'code' => 'account_suspended',
                'message' => $user->suspended_reason ?: 'Your account has been suspended by the administrator.',
            ], 403);
        }

        RateLimiter::clear($throttleKey);

        $token = $user->createToken('web-session', ['user'])->plainTextToken;
        $user->load('socialAccounts');

        return response()->json([
            'token' => $token,
            'user' => new UserResource($user),
            'pending_invitations_count' => $user->pendingInvitations()->count(),
        ]);
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['ok' => true]);
    }

    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->load('socialAccounts');
        $groups = $user->groups()
            ->where('is_archived', false)
            ->withCount([
                'members',
                'tasks',
                'tasks as done_tasks_count' => fn ($q) => $q->where('status', 'done'),
                'tasks as open_tasks_count' => fn ($q) => $q->where('status', '!=', 'done'),
            ])
            ->orderBy('name')
            ->get();

        return response()->json([
            'user' => new UserResource($user),
            'groups' => GroupResource::collection($groups),
            'pending_invitations_count' => $user->pendingInvitations()->count(),
            'app_status' => AppSetting::publicStatus(),
            'admin_oauth_active' => AdminAccess::validateAdminOAuthToken($user)['valid'],
        ]);
    }
}
