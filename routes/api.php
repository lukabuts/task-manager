<?php

use App\Http\Controllers\Api\V1\AdminController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CommentController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\GroupController;
use App\Http\Controllers\Api\V1\InvitationController;
use App\Http\Controllers\Api\V1\LegalController;
use App\Http\Controllers\Api\V1\OAuthController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\SubtaskController;
use App\Http\Controllers\Api\V1\TaskController;
use App\Models\AppSetting;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Public auth & invitation preview endpoints
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::get('/auth/oauth/providers', [OAuthController::class, 'providers']);
    Route::get('/auth/oauth/{provider}/url', [OAuthController::class, 'redirectUrl'])
        ->whereIn('provider', ['google', 'github']);
    Route::post('/auth/oauth/{provider}/callback', [OAuthController::class, 'callback'])
        ->whereIn('provider', ['google', 'github']);
    Route::get('/invitations/{token}', [InvitationController::class, 'show']);

    // Public status (controls maintenance banner, announcements, OAuth availability)
    Route::get('/public/status', function () {
        $status = AppSetting::publicStatus();
        $status['oauth_configured'] = [
            'google' => !empty(config('services.google.client_id')) && !empty(config('services.google.client_secret')),
            'github' => !empty(config('services.github.client_id')) && !empty(config('services.github.client_secret')),
        ];
        return response()->json($status);
    });

    // Public legal document versions & metadata
    Route::get('/legal/versions', [LegalController::class, 'versions']);

    // Health check
    Route::get('/health', fn () => response()->json(['status' => 'ok', 'service' => 'organizer-api']));

    // Authenticated API routes (Sanctum)
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);

        // Legal consent & data-subject rights (available even during maintenance/re-consent)
        Route::post('/legal/accept', [LegalController::class, 'accept']);
        Route::get('/legal/consents', [LegalController::class, 'consents']);
        Route::get('/legal/export', [LegalController::class, 'export']);

        // Workspace routes guarded by suspension & maintenance mode checks
        Route::middleware('app.available')->group(function () {
            Route::post('/auth/oauth/{provider}/link', [OAuthController::class, 'link'])
                ->whereIn('provider', ['google', 'github']);
            Route::delete('/auth/oauth/{provider}', [OAuthController::class, 'unlink'])
                ->whereIn('provider', ['google', 'github']);

            // Aggregated Dashboard (1 request for SSR)
            Route::get('/dashboard', [DashboardController::class, 'index']);

            // Profile & Settings
            Route::patch('/profile', [ProfileController::class, 'update']);
            Route::put('/profile/password', [ProfileController::class, 'updatePassword']);
            Route::post('/profile/photo', [ProfileController::class, 'updatePhoto']);
            Route::delete('/profile/photo', [ProfileController::class, 'deletePhoto']);
            Route::delete('/profile', [ProfileController::class, 'destroy']);

            // Groups & RBAC
            Route::get('/groups', [GroupController::class, 'index']);
            Route::post('/groups', [GroupController::class, 'store']);
            Route::get('/groups/{groupKey}', [GroupController::class, 'show']);
            Route::patch('/groups/{group}', [GroupController::class, 'update']);
            Route::delete('/groups/{group}', [GroupController::class, 'destroy']);
            Route::post('/groups/{group}/members/invite', [GroupController::class, 'invite']);
            Route::patch('/groups/{group}/members/{member}', [GroupController::class, 'updateMemberRole']);
            Route::delete('/groups/{group}/members/{member}', [GroupController::class, 'removeMember']);
            Route::delete('/groups/{group}/invitations/{invitation}', [GroupController::class, 'revokeInvitation']);
            Route::post('/groups/{group}/labels', [GroupController::class, 'storeLabel']);
            Route::delete('/groups/{group}/labels/{label}', [GroupController::class, 'destroyLabel']);

            // Invitations Inbox
            Route::get('/invitations', [InvitationController::class, 'index']);
            Route::post('/invitations/{token}/accept', [InvitationController::class, 'accept']);
            Route::post('/invitations/{token}/decline', [InvitationController::class, 'decline']);

            // Tasks (Kanban, List, Calendar, Bulk, Reorder)
            Route::get('/tasks', [TaskController::class, 'index']);
            Route::post('/tasks', [TaskController::class, 'store']);
            Route::post('/tasks/reorder', [TaskController::class, 'reorder']);
            Route::post('/tasks/bulk', [TaskController::class, 'bulk']);
            Route::get('/tasks/{task}', [TaskController::class, 'show']);
            Route::patch('/tasks/{task}', [TaskController::class, 'update']);
            Route::delete('/tasks/{task}', [TaskController::class, 'destroy']);

            // Subtasks
            Route::post('/tasks/{task}/subtasks', [SubtaskController::class, 'store']);
            Route::patch('/tasks/{task}/subtasks/{subtask}', [SubtaskController::class, 'update']);
            Route::delete('/tasks/{task}/subtasks/{subtask}', [SubtaskController::class, 'destroy']);

            // Comments
            Route::post('/tasks/{task}/comments', [CommentController::class, 'store']);
            Route::delete('/tasks/{task}/comments/{comment}', [CommentController::class, 'destroy']);
        });

        // Strict single-admin OAuth-only control plane API
        Route::prefix('admin')->middleware('admin.oauth')->group(function () {
            Route::get('/me', [AdminController::class, 'me']);
            Route::get('/overview', [AdminController::class, 'overview']);

            Route::get('/users', [AdminController::class, 'users']);
            Route::get('/users/{user}', [AdminController::class, 'showUser']);
            Route::patch('/users/{user}', [AdminController::class, 'updateUser']);
            Route::post('/users/{user}/revoke-tokens', [AdminController::class, 'revokeUserTokens']);
            Route::delete('/users/{user}', [AdminController::class, 'deleteUser']);

            Route::get('/tasks', [AdminController::class, 'tasks']);
            Route::get('/tasks/export.csv', [AdminController::class, 'exportTasksCsv']);
            Route::post('/tasks/bulk', [AdminController::class, 'bulkTasks']);
            Route::patch('/tasks/{task}', [AdminController::class, 'updateTask']);
            Route::delete('/tasks/{task}', [AdminController::class, 'deleteTask']);

            Route::get('/groups', [AdminController::class, 'groups']);
            Route::patch('/groups/{group}', [AdminController::class, 'updateGroup']);
            Route::delete('/groups/{group}', [AdminController::class, 'deleteGroup']);

            Route::get('/settings', [AdminController::class, 'settings']);
            Route::patch('/settings/{key}', [AdminController::class, 'updateSetting']);

            Route::get('/security', [AdminController::class, 'security']);
            Route::delete('/security/sessions/{tokenId}', [AdminController::class, 'revokeSession'])
                ->whereNumber('tokenId');
            Route::post('/security/sessions/revoke-others', [AdminController::class, 'revokeOtherSessions']);

            Route::get('/audit', [AdminController::class, 'audit']);
            Route::get('/audit/export.json', [AdminController::class, 'exportAuditJson']);

            Route::get('/system', [AdminController::class, 'system']);
            Route::get('/system/backup.json', [AdminController::class, 'backupJson']);
            Route::post('/system/clear-cache', [AdminController::class, 'clearCache']);
        });
    });
});
