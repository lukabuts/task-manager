<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    public function update(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'string', 'lowercase', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'locale' => ['sometimes', 'in:en,ka'],
            'theme' => ['sometimes', 'in:light,dark,system'],
            'preferences' => ['sometimes', 'array'],
            'preferences.palette' => ['sometimes', 'string', 'in:amber,pixel_blue,sage,lavender,terracotta,rose,terminal,monochrome,custom'],
            'preferences.custom_color' => ['sometimes', 'nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'preferences.surface_tint' => ['sometimes', 'string', 'in:tinted,neutral'],
            'preferences.font_family' => ['sometimes', 'string', 'in:inter,jakarta,grotesk,plex,lora,nunito,mono,system'],
            'preferences.font_scale' => ['sometimes', 'string', 'in:sm,md,lg'],
            'preferences.radius' => ['sometimes', 'string', 'in:sharp,default,rounded'],
            'preferences.density' => ['sometimes', 'string', 'in:compact,comfortable,spacious'],
        ]);

        if (isset($validated['email'])) {
            $incomingEmail = Str::lower($validated['email']);
            if ($user->isAdminAccount() && !\App\Support\AdminAccess::isAdminEmail($incomingEmail)) {
                return response()->json([
                    'code' => 'admin_email_locked',
                    'message' => 'The administrator email address cannot be changed.',
                ], 403);
            }
            if (!$user->isAdminAccount() && \App\Support\AdminAccess::isAdminEmail($incomingEmail)) {
                return response()->json([
                    'code' => 'email_reserved',
                    'message' => 'This email address is reserved.',
                ], 403);
            }
        }

        $incomingPrefs = $validated['preferences'] ?? null;
        unset($validated['preferences']);

        $user->fill($validated);

        if (is_array($incomingPrefs)) {
            $user->preferences = array_merge($user->resolvedPreferences(), $incomingPrefs);
        }

        if ($user->isDirty('email')) {
            $user->email_verified_at = null;
        }

        $user->save();
        $user->load('socialAccounts');

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->isAdminAccount()) {
            return response()->json([
                'code' => 'admin_oauth_only',
                'message' => 'Administrator account is locked to passwordless Google and GitHub OAuth.',
            ], 403);
        }

        if ($user->hasPassword()) {
            $validated = $request->validate([
                'current_password' => ['required', 'current_password'],
                'password' => ['required', 'confirmed', Password::defaults()],
            ]);
        } else {
            $validated = $request->validate([
                'password' => ['required', 'confirmed', Password::defaults()],
            ]);
        }

        $user->update([
            'password' => Hash::make($validated['password']),
        ]);

        $user->load('socialAccounts');

        return response()->json([
            'ok' => true,
            'user' => new UserResource($user),
        ]);
    }

    public function updatePhoto(Request $request): JsonResponse
    {
        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpeg,png,jpg,webp', 'max:2048'],
        ]);

        $user = $request->user();

        if ($request->hasFile('photo')) {
            $imagePath = '/storage/' . $request->file('photo')->store('profile_images', 'public');
            if ($user->photo && str_starts_with($user->photo, '/storage/')) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $user->photo));
            }
            $user->photo = $imagePath;
            $user->save();
        }

        $user->load('socialAccounts');

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    public function deletePhoto(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user->photo) {
            if (str_starts_with($user->photo, '/storage/')) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $user->photo));
            }
            $user->photo = null;
            $user->save();
        }

        $user->load('socialAccounts');

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->isAdminAccount()) {
            return response()->json([
                'code' => 'admin_protected',
                'message' => 'The administrator account cannot be deleted from profile settings.',
            ], 403);
        }

        if ($user->hasPassword()) {
            $request->validate([
                'password' => ['required', 'current_password'],
            ]);
        } else {
            $validated = $request->validate([
                'confirm_email' => ['required', 'string', 'email'],
            ]);

            if (Str::lower($validated['confirm_email']) !== Str::lower($user->email)) {
                throw ValidationException::withMessages([
                    'confirm_email' => ['Email address does not match your account.'],
                ]);
            }
        }

        $user->tokens()->delete();
        $user->delete();

        return response()->json(['ok' => true]);
    }
}
