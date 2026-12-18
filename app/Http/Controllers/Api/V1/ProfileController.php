<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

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

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::defaults()],
        ]);

        $request->user()->update([
            'password' => Hash::make($validated['password']),
        ]);

        return response()->json(['ok' => true]);
    }

    public function updatePhoto(Request $request): JsonResponse
    {
        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpeg,png,jpg,webp', 'max:2048'],
        ]);

        $user = $request->user();

        if ($request->hasFile('photo')) {
            $imagePath = '/storage/' . $request->file('photo')->store('profile_images', 'public');
            if ($user->photo) {
                Storage::disk('public')->delete(str_replace('/storage/', '', $user->photo));
            }
            $user->photo = $imagePath;
            $user->save();
        }

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    public function deletePhoto(Request $request): JsonResponse
    {
        $user = $request->user();
        if ($user->photo) {
            Storage::disk('public')->delete(str_replace('/storage/', '', $user->photo));
            $user->photo = null;
            $user->save();
        }

        return response()->json([
            'user' => new UserResource($user),
        ]);
    }

    public function destroy(Request $request): JsonResponse
    {
        $request->validate([
            'password' => ['required', 'current_password'],
        ]);

        $user = $request->user();
        $user->tokens()->delete();
        $user->delete();

        return response()->json(['ok' => true]);
    }
}
