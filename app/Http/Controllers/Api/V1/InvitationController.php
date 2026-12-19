<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\GroupInvitationResource;
use App\Http\Resources\GroupResource;
use App\Models\GroupInvitation;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InvitationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $invitations = $request->user()
            ->pendingInvitations()
            ->with(['group' => fn ($q) => $q->withCount('members'), 'inviter'])
            ->latest()
            ->get();

        return response()->json([
            'invitations' => GroupInvitationResource::collection($invitations),
        ]);
    }

    public function show(string $token): JsonResponse
    {
        $invitation = GroupInvitation::where('token', $token)
            ->with(['group' => fn ($q) => $q->withCount('members'), 'inviter'])
            ->first();

        if (!$invitation) {
            return response()->json(['message' => 'Invitation not found.'], 404);
        }

        return response()->json([
            'invitation' => new GroupInvitationResource($invitation),
            'is_expired' => $invitation->isExpired(),
        ]);
    }

    public function accept(Request $request, string $token): JsonResponse
    {
        $user = $request->user();
        $invitation = GroupInvitation::where('token', $token)->with('group')->first();

        if (!$invitation || $invitation->status !== 'pending' || $invitation->isExpired()) {
            return response()->json(['message' => 'Invitation is no longer valid.'], 422);
        }

        $group = $invitation->group;
        if (!$group) {
            return response()->json(['message' => 'Group no longer exists.'], 404);
        }

        DB::transaction(function () use ($group, $user, $invitation) {
            if (!$group->hasMember($user)) {
                $group->members()->attach($user->id, [
                    'role' => $invitation->role,
                    'joined_at' => now(),
                ]);
            }
            $invitation->update(['status' => 'accepted']);
        });

        $group->loadCount(['members', 'tasks']);

        return response()->json([
            'group' => new GroupResource($group),
        ]);
    }

    public function decline(Request $request, string $token): JsonResponse
    {
        $invitation = GroupInvitation::where('token', $token)->first();

        if (!$invitation || $invitation->status !== 'pending') {
            return response()->json(['message' => 'Invitation is no longer valid.'], 422);
        }

        $invitation->update(['status' => 'declined']);

        return response()->json(['ok' => true]);
    }
}
