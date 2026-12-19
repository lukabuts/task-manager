<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\GroupInvitation;
use App\Models\Task;
use App\Models\TaskActivity;
use App\Models\TaskComment;
use App\Models\UserConsent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class LegalController extends Controller
{
    public function versions(): JsonResponse
    {
        return response()->json([
            'terms_version' => (string) config('legal.terms_version', '1.0.0'),
            'privacy_version' => (string) config('legal.privacy_version', '1.0.0'),
            'cookies_version' => (string) config('legal.cookies_version', '1.0.0'),
            'data_protection_version' => (string) config('legal.data_protection_version', '1.0.0'),
            'effective_date' => (string) config('legal.effective_date', '2026-12-19'),
            'min_age' => (int) config('legal.min_age', 16),
            'operator_name' => (string) config('legal.operator_name', 'Luka Butskhrikidze'),
            'contact_email' => (string) config('legal.contact_email', 'luka@lukabuts.site'),
            'jurisdiction' => (string) config('legal.jurisdiction', 'Georgia'),
        ]);
    }

    public function accept(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user->isSuspended()) {
            return response()->json([
                'code' => 'account_suspended',
                'message' => $user->suspended_reason ?: 'Your account has been suspended by the administrator.',
            ], 403);
        }

        $validated = $request->validate([
            'accept_terms' => ['required', 'accepted'],
            'acknowledge_privacy' => ['required', 'accepted'],
            'source' => ['sometimes', 'in:reconsent,oauth_signup,settings'],
            'locale' => ['sometimes', 'in:en,ka'],
        ], [
            'accept_terms.accepted' => 'You must agree to the Terms of Use and confirm you are at least 16 years old.',
            'acknowledge_privacy.accepted' => 'You must acknowledge the Privacy Notice before continuing.',
        ]);

        UserConsent::recordAcceptance(
            $user,
            $request,
            $validated['source'] ?? 'reconsent',
            $validated['locale'] ?? $user->locale ?? 'en'
        );

        $user->refresh()->load('socialAccounts');

        return response()->json([
            'ok' => true,
            'user' => new UserResource($user),
            'legal' => $user->legalStatus(),
        ]);
    }

    public function consents(Request $request): JsonResponse
    {
        $user = $request->user();

        $history = $user->consents()
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(50)
            ->get()
            ->map(fn (UserConsent $c) => [
                'id' => $c->id,
                'document_type' => $c->document_type,
                'document_version' => $c->document_version,
                'action' => $c->action,
                'source' => $c->source,
                'locale' => $c->locale,
                'created_at' => $c->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        return response()->json([
            'legal' => $user->legalStatus(),
            'history' => $history,
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        $user = $request->user();
        $user->load(['socialAccounts', 'groups', 'labels']);
        $email = Str::lower((string) $user->email);

        $consentHistory = $user->consents()
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (UserConsent $c) => [
                'id' => $c->id,
                'document_type' => $c->document_type,
                'document_version' => $c->document_version,
                'action' => $c->action,
                'source' => $c->source,
                'locale' => $c->locale,
                'ip_address' => $c->ip_address,
                'user_agent' => $c->user_agent,
                'created_at' => $c->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        $socialAccounts = $user->socialAccounts
            ->map(fn ($acc) => [
                'provider' => $acc->provider,
                'provider_email' => $acc->provider_email,
                'provider_name' => $acc->provider_name,
                'provider_avatar' => $acc->provider_avatar,
                'connected_at' => $acc->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        $activeSessions = $user->tokens()
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($tok) => [
                'name' => $tok->name,
                'abilities' => $tok->abilities,
                'last_used_at' => $tok->last_used_at?->toISOString(),
                'created_at' => $tok->created_at?->toISOString(),
                'expires_at' => $tok->expires_at?->toISOString(),
            ])
            ->values()
            ->all();

        $groups = $user->groups
            ->map(fn ($g) => [
                'id' => $g->id,
                'name' => $g->name,
                'slug' => $g->slug,
                'key' => $g->key,
                'description' => $g->description,
                'role' => $g->pivot?->role,
                'joined_at' => $g->pivot?->joined_at,
                'is_owner' => $g->owner_id === $user->id,
                'is_archived' => (bool) $g->is_archived,
                'created_at' => $g->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        $invitationsSent = GroupInvitation::where('invited_by', $user->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (GroupInvitation $inv) => [
                'id' => $inv->id,
                'group_id' => $inv->group_id,
                'email' => $inv->email,
                'role' => $inv->role,
                'status' => $inv->status,
                'expires_at' => $inv->expires_at?->toISOString(),
                'created_at' => $inv->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        $invitationsReceived = GroupInvitation::whereRaw('LOWER(email) = ?', [$email])
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (GroupInvitation $inv) => [
                'id' => $inv->id,
                'group_id' => $inv->group_id,
                'email' => $inv->email,
                'role' => $inv->role,
                'status' => $inv->status,
                'expires_at' => $inv->expires_at?->toISOString(),
                'created_at' => $inv->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        $labels = $user->labels
            ->map(fn ($label) => [
                'id' => $label->id,
                'group_id' => $label->group_id,
                'name' => $label->name,
                'color' => $label->color,
                'created_at' => $label->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        $tasks = Task::with(['subtasks', 'labels'])
            ->where(function ($q) use ($user) {
                $q->where('user_id', $user->id)
                    ->orWhere('assignee_id', $user->id);
            })
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Task $t) => [
                'id' => $t->id,
                'code' => $t->code,
                'group_id' => $t->group_id,
                'creator_id' => $t->user_id,
                'assignee_id' => $t->assignee_id,
                'name' => $t->name,
                'description' => $t->description,
                'status' => $t->status,
                'priority' => $t->priority,
                'completed' => (bool) $t->completed,
                'completed_at' => $t->completed_at?->toISOString(),
                'start_date' => $t->start_date?->format('Y-m-d'),
                'due_date' => $t->due_date?->format('Y-m-d'),
                'estimated_minutes' => $t->estimated_minutes,
                'labels' => $t->labels->pluck('name')->values()->all(),
                'subtasks' => $t->subtasks->map(fn ($s) => [
                    'id' => $s->id,
                    'title' => $s->title,
                    'completed' => (bool) $s->completed,
                    'position' => $s->position,
                    'assignee_id' => $s->assignee_id,
                ])->values()->all(),
                'created_at' => $t->created_at?->toISOString(),
                'updated_at' => $t->updated_at?->toISOString(),
            ])
            ->values()
            ->all();

        $comments = TaskComment::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (TaskComment $c) => [
                'id' => $c->id,
                'task_id' => $c->task_id,
                'body' => $c->body,
                'created_at' => $c->created_at?->toISOString(),
                'updated_at' => $c->updated_at?->toISOString(),
            ])
            ->values()
            ->all();

        $activities = TaskActivity::where('user_id', $user->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (TaskActivity $a) => [
                'id' => $a->id,
                'task_id' => $a->task_id,
                'action' => $a->action,
                'meta' => $a->meta,
                'created_at' => $a->created_at?->toISOString(),
            ])
            ->values()
            ->all();

        $payload = [
            'export_metadata' => [
                'exported_at' => now()->toISOString(),
                'format_version' => '1.0',
                'service' => 'Organizer',
                'controller' => (string) config('legal.operator_name', 'Luka Butskhrikidze'),
                'contact_email' => (string) config('legal.contact_email', 'luka@lukabuts.site'),
                'jurisdiction' => (string) config('legal.jurisdiction', 'Georgia'),
            ],
            'account' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'locale' => $user->locale ?? 'en',
                'theme' => $user->theme ?? 'system',
                'preferences' => $user->resolvedPreferences(),
                'photo' => $user->photo,
                'email_verified_at' => $user->email_verified_at?->toISOString(),
                'has_password' => $user->hasPassword(),
                'created_at' => $user->created_at?->toISOString(),
                'updated_at' => $user->updated_at?->toISOString(),
            ],
            'legal_consents' => [
                'status' => $user->legalStatus(),
                'history' => $consentHistory,
            ],
            'connected_oauth_accounts' => $socialAccounts,
            'active_sessions' => $activeSessions,
            'groups' => $groups,
            'group_invitations_sent' => $invitationsSent,
            'group_invitations_received' => $invitationsReceived,
            'labels' => $labels,
            'tasks' => $tasks,
            'comments' => $comments,
            'activities' => $activities,
        ];

        $filename = 'organizer-personal-data-export-' . now()->format('Y-m-d') . '.json';

        return response()->json(
            $payload,
            200,
            [
                'Content-Disposition' => 'attachment; filename="' . $filename . '"',
                'Cache-Control' => 'no-store, no-cache, must-revalidate',
            ],
            JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE
        );
    }
}
