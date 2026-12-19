<?php

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;

uses(RefreshDatabase::class);

test('full v1 api workflow: auth, groups, invitations, rbac, tasks, subtasks, comments, reorder, bulk, dashboard', function () {
    // 1. Register two users
    $ownerRes = $this->postJson('/api/v1/auth/register', [
        'name' => 'Luka Owner',
        'email' => 'owner@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
        'locale' => 'ka',
        'accept_terms' => true,
        'acknowledge_privacy' => true,
    ])->assertStatus(201);

    $ownerToken = $ownerRes->json('token');
    expect($ownerToken)->not->toBeEmpty();
    expect($ownerRes->json('user.locale'))->toBe('ka');

    $memberRes = $this->postJson('/api/v1/auth/register', [
        'name' => 'Nino Member',
        'email' => 'member@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
        'locale' => 'en',
        'accept_terms' => true,
        'acknowledge_privacy' => true,
    ])->assertStatus(201);

    $memberToken = $memberRes->json('token');
    $memberId = $memberRes->json('user.id');

    // 2. Owner creates a group
    $groupRes = $this->withToken($ownerToken)->postJson('/api/v1/groups', [
        'name' => 'Core Engineering',
        'key' => 'ENG',
        'description' => 'Product engineering sprints',
        'color' => '#F59E0B',
    ])->assertStatus(201);

    $groupId = $groupRes->json('group.id');
    $groupSlug = $groupRes->json('group.slug');
    expect($groupRes->json('group.key'))->toBe('ENG');
    expect($groupRes->json('group.my_role'))->toBe('owner');
    expect($groupRes->json('group.labels'))->toHaveCount(4);

    // 3. Owner invites member
    $inviteRes = $this->withToken($ownerToken)->postJson("/api/v1/groups/{$groupId}/members/invite", [
        'email' => 'member@example.com',
        'role' => 'member',
    ])->assertStatus(201);

    $inviteToken = $inviteRes->json('invitation.token');
    expect($inviteToken)->not->toBeEmpty();

    // 4. Member sees invitation and accepts it
    $this->withToken($memberToken)->getJson('/api/v1/invitations')
        ->assertOk()
        ->assertJsonCount(1, 'invitations');

    $this->withToken($memberToken)->postJson("/api/v1/invitations/{$inviteToken}/accept")
        ->assertOk();

    // 5. Owner creates a task in the group assigned to member
    $labelId = $groupRes->json('group.labels.0.id');
    $taskRes = $this->withToken($ownerToken)->postJson('/api/v1/tasks', [
        'name' => 'Ship Next.js SSR Landing Page',
        'description' => '<p>Build bilingual landing page with SEO.</p>',
        'group_id' => $groupId,
        'assignee_id' => $memberId,
        'status' => 'todo',
        'priority' => 'high',
        'due_date' => now()->addDays(3)->toDateString(),
        'label_ids' => [$labelId],
        'subtasks' => ['Add JSON-LD schema', 'Add Georgian copy'],
    ])->assertStatus(201);

    $taskId = $taskRes->json('task.id');
    expect($taskRes->json('task.code'))->toBe('ENG-1');
    expect($taskRes->json('task.subtasks'))->toHaveCount(2);

    // 6. Member moves task via Kanban reorder & adds comment & toggles subtask
    $this->withToken($memberToken)->postJson('/api/v1/tasks/reorder', [
        'items' => [
            ['id' => $taskId, 'status' => 'in_progress', 'position' => 0],
        ],
    ])->assertOk();

    $subtaskId = $taskRes->json('task.subtasks.0.id');
    $this->withToken($memberToken)->patchJson("/api/v1/tasks/{$taskId}/subtasks/{$subtaskId}", [
        'completed' => true,
    ])->assertOk()->assertJsonPath('subtask.completed', true);

    $this->withToken($memberToken)->postJson("/api/v1/tasks/{$taskId}/comments", [
        'body' => 'Started working on SSR metadata!',
    ])->assertStatus(201);

    // 7. Verify Group show endpoint returns tasks, members, labels in 1 call
    $showGroup = $this->withToken($memberToken)->getJson("/api/v1/groups/{$groupSlug}")
        ->assertOk();
    expect($showGroup->json('tasks'))->toHaveCount(1);
    expect($showGroup->json('tasks.0.status'))->toBe('in_progress');
    expect($showGroup->json('group.members'))->toHaveCount(2);

    // 8. Verify Dashboard endpoint returns aggregated stats in 1 call
    $dash = $this->withToken($memberToken)->getJson('/api/v1/dashboard')
        ->assertOk();
    expect($dash->json('stats.total'))->toBe(1);
    expect($dash->json('stats.in_progress'))->toBe(1);
    expect($dash->json('groups'))->toHaveCount(1);

    // 9. Verify RBAC: member cannot update group settings, viewer cannot create tasks
    $this->withToken($memberToken)->patchJson("/api/v1/groups/{$groupId}", [
        'name' => 'Hacked',
    ])->assertStatus(403);

    $this->withToken($ownerToken)->patchJson("/api/v1/groups/{$groupId}/members/{$memberId}", [
        'role' => 'viewer',
    ])->assertOk();

    $this->withToken($memberToken)->postJson('/api/v1/tasks', [
        'name' => 'Should be forbidden',
        'group_id' => $groupId,
    ])->assertStatus(403);

    // 10. Bulk action by owner
    $this->withToken($ownerToken)->postJson('/api/v1/tasks/bulk', [
        'task_ids' => [$taskId],
        'action' => 'status',
        'value' => 'done',
    ])->assertOk()->assertJsonPath('affected', 1);

    $this->withToken($ownerToken)->getJson("/api/v1/tasks/{$taskId}")
        ->assertOk()
        ->assertJsonPath('task.completed', true)
        ->assertJsonPath('task.status', 'done');
});

test('profile preferences can be partially updated, retrieved, and validated', function () {
    $registerRes = $this->postJson('/api/v1/auth/register', [
        'name' => 'Custom User',
        'email' => 'custom@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
        'accept_terms' => true,
        'acknowledge_privacy' => true,
    ])->assertStatus(201);

    $token = $registerRes->json('token');

    // Defaults returned on registration
    expect($registerRes->json('user.preferences.palette'))->toBe('amber');
    expect($registerRes->json('user.preferences.font_family'))->toBe('inter');
    expect($registerRes->json('user.preferences.surface_tint'))->toBe('tinted');

    // Partial update merges with existing preferences without wiping defaults
    $patchRes = $this->withToken($token)->patchJson('/api/v1/profile', [
        'theme' => 'dark',
        'preferences' => [
            'palette' => 'custom',
            'custom_color' => '#3B82F6',
            'font_family' => 'mono',
            'radius' => 'sharp',
        ],
    ])->assertOk();

    expect($patchRes->json('user.theme'))->toBe('dark');
    expect($patchRes->json('user.preferences.palette'))->toBe('custom');
    expect($patchRes->json('user.preferences.custom_color'))->toBe('#3B82F6');
    expect($patchRes->json('user.preferences.font_family'))->toBe('mono');
    expect($patchRes->json('user.preferences.radius'))->toBe('sharp');
    expect($patchRes->json('user.preferences.density'))->toBe('comfortable');
    expect($patchRes->json('user.preferences.font_scale'))->toBe('md');
    expect($patchRes->json('user.preferences.surface_tint'))->toBe('tinted');

    // Persisted and returned on /api/v1/auth/me
    $meRes = $this->withToken($token)->getJson('/api/v1/auth/me')->assertOk();
    expect($meRes->json('user.preferences.palette'))->toBe('custom');
    expect($meRes->json('user.preferences.custom_color'))->toBe('#3B82F6');
    expect($meRes->json('user.preferences.font_family'))->toBe('mono');

    // Validation rejects invalid palette and hex color
    $this->withToken($token)->patchJson('/api/v1/profile', [
        'preferences' => [
            'palette' => 'neon_invalid',
            'custom_color' => 'not-a-hex',
        ],
    ])->assertStatus(422)
        ->assertJsonValidationErrors(['preferences.palette', 'preferences.custom_color']);
});

test('oauth providers, mocked google/github auth, linking, lockout guard, and passwordless flows', function () {
    config()->set('services.google.client_id', 'google-test-id');
    config()->set('services.google.client_secret', 'google-test-secret');
    config()->set('services.google.redirect', 'https://task-manager.lukabuts.site/api/auth/oauth/google/callback');
    config()->set('services.github.client_id', 'github-test-id');
    config()->set('services.github.client_secret', 'github-test-secret');
    config()->set('services.github.redirect', 'https://task-manager.lukabuts.site/api/auth/oauth/github/callback');

    $this->getJson('/api/v1/auth/oauth/providers')
        ->assertOk()
        ->assertJson(['google' => true, 'github' => true]);

    $gUrl = $this->getJson('/api/v1/auth/oauth/google/url?state=teststate1234567890&code_challenge=abc')
        ->assertOk()
        ->json('url');
    expect($gUrl)->toContain('accounts.google.com');

    $ghUrl = $this->getJson('/api/v1/auth/oauth/github/url?state=teststate1234567890')
        ->assertOk()
        ->json('url');
    expect($ghUrl)->toContain('github.com/login/oauth/authorize');

    Http::fake([
        'https://oauth2.googleapis.com/token' => Http::response(['access_token' => 'g-access']),
        'https://openidconnect.googleapis.com/v1/userinfo' => Http::response([
            'sub' => 'google-uid-1',
            'email' => 'oauth@example.com',
            'email_verified' => true,
            'name' => 'OAuth User',
            'picture' => 'https://example.com/avatar.png',
        ]),
        'https://github.com/login/oauth/access_token' => Http::response(['access_token' => 'gh-access']),
        'https://api.github.com/user' => Http::response([
            'id' => 987654,
            'login' => 'oauthgh',
            'name' => 'OAuth GH',
            'avatar_url' => 'https://avatars.githubusercontent.com/u/987654',
        ]),
        'https://api.github.com/user/emails' => Http::response([
            ['email' => 'oauth@example.com', 'verified' => true, 'primary' => true],
        ]),
    ]);

    // First sign-in via Google creates passwordless user
    $googleRes = $this->postJson('/api/v1/auth/oauth/google/callback', [
        'code' => 'google-code',
        'code_verifier' => 'verifier',
        'locale' => 'en',
    ])->assertOk();

    $token = $googleRes->json('token');
    expect($googleRes->json('user.has_password'))->toBeFalse();
    expect($googleRes->json('user.social_accounts'))->toHaveCount(1);

    // Cannot unlink last authentication method
    $this->withToken($token)->deleteJson('/api/v1/auth/oauth/google')
        ->assertStatus(422)
        ->assertJsonPath('code', 'last_auth_method');

    // Verified email from GitHub auto-links to existing account
    $ghRes = $this->postJson('/api/v1/auth/oauth/github/callback', [
        'code' => 'github-code',
    ])->assertOk();
    expect($ghRes->json('user.id'))->toBe($googleRes->json('user.id'));
    expect($ghRes->json('user.social_accounts'))->toHaveCount(2);

    // Can now unlink Google because GitHub remains connected
    $this->withToken($token)->deleteJson('/api/v1/auth/oauth/google')
        ->assertOk()
        ->assertJsonCount(1, 'user.social_accounts');

    // OAuth-only user can set a password without current_password
    $this->withToken($token)->putJson('/api/v1/profile/password', [
        'password' => 'newsecret123',
        'password_confirmation' => 'newsecret123',
    ])->assertOk()
        ->assertJsonPath('user.has_password', true);

    // Separate passwordless user can delete account via confirm_email
    Http::fake([
        'https://oauth2.googleapis.com/token' => Http::response(['access_token' => 'g-access-2']),
        'https://openidconnect.googleapis.com/v1/userinfo' => Http::response([
            'sub' => 'google-uid-2',
            'email' => 'delete-me@example.com',
            'email_verified' => true,
            'name' => 'Delete Me',
        ]),
    ]);
    $delRes = $this->postJson('/api/v1/auth/oauth/google/callback', ['code' => 'c2'])->assertOk();
    $delToken = $delRes->json('token');

    $this->withToken($delToken)->deleteJson('/api/v1/profile', [
        'confirm_email' => 'wrong@example.com',
    ])->assertStatus(422);

    $this->withToken($delToken)->deleteJson('/api/v1/profile', [
        'confirm_email' => 'delete-me@example.com',
    ])->assertOk();
});

test('legal consent enforcement, audit history, reconsent, json export, and full data erasure', function () {
    // Public versions endpoint
    $this->getJson('/api/v1/legal/versions')
        ->assertOk()
        ->assertJsonPath('terms_version', '1.0.0')
        ->assertJsonPath('min_age', 16);

    // Registration rejected without explicit consent checkboxes
    $this->postJson('/api/v1/auth/register', [
        'name' => 'No Consent',
        'email' => 'noconsent@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
    ])->assertStatus(422)
        ->assertJsonValidationErrors(['accept_terms', 'acknowledge_privacy']);

    // Registration succeeds with both checkboxes accepted
    $reg = $this->postJson('/api/v1/auth/register', [
        'name' => 'Legal User',
        'email' => 'legal@example.com',
        'password' => 'password123',
        'password_confirmation' => 'password123',
        'locale' => 'en',
        'accept_terms' => true,
        'acknowledge_privacy' => true,
    ])->assertStatus(201);

    $token = $reg->json('token');
    expect($reg->json('user.legal.accepted'))->toBeTrue();
    expect($reg->json('user.legal.terms_version'))->toBe('1.0.0');

    // Audit history contains 3 immutable entries
    $consents = $this->withToken($token)->getJson('/api/v1/legal/consents')->assertOk();
    expect($consents->json('history'))->toHaveCount(3);
    $types = collect($consents->json('history'))->pluck('document_type')->all();
    expect($types)->toContain('terms_of_service', 'privacy_notice', 'age_confirmation');

    // Re-consent records a fresh set of audit entries
    $this->withToken($token)->postJson('/api/v1/legal/accept', [
        'accept_terms' => true,
        'acknowledge_privacy' => true,
        'source' => 'reconsent',
        'locale' => 'ka',
    ])->assertOk()->assertJsonPath('legal.accepted', true);

    $consentsAfter = $this->withToken($token)->getJson('/api/v1/legal/consents')->assertOk();
    expect($consentsAfter->json('history'))->toHaveCount(6);

    // JSON data export excludes password hash and includes expected sections
    $export = $this->withToken($token)->get('/api/v1/legal/export')->assertOk();
    expect($export->headers->get('Content-Disposition'))->toContain('attachment; filename="organizer-personal-data-export-');
    $data = $export->json();
    expect($data)->toHaveKeys([
        'export_metadata',
        'account',
        'legal_consents',
        'connected_oauth_accounts',
        'active_sessions',
        'groups',
        'group_invitations_sent',
        'group_invitations_received',
        'labels',
        'tasks',
        'comments',
        'activities',
    ]);
    expect($data['account'])->not->toHaveKey('password');
    expect($data['account']['email'])->toBe('legal@example.com');

    // Full account deletion purges user and related consents/tokens
    $userId = $reg->json('user.id');
    $this->withToken($token)->deleteJson('/api/v1/profile', [
        'password' => 'password123',
    ])->assertOk();

    expect(User::find($userId))->toBeNull();
    expect(\App\Models\UserConsent::where('user_id', $userId)->count())->toBe(0);
});
