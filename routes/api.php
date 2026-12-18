<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\CommentController;
use App\Http\Controllers\Api\V1\DashboardController;
use App\Http\Controllers\Api\V1\GroupController;
use App\Http\Controllers\Api\V1\InvitationController;
use App\Http\Controllers\Api\V1\ProfileController;
use App\Http\Controllers\Api\V1\SubtaskController;
use App\Http\Controllers\Api\V1\TaskController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Public auth & invitation preview endpoints
    Route::post('/auth/register', [AuthController::class, 'register']);
    Route::post('/auth/login', [AuthController::class, 'login']);
    Route::get('/invitations/{token}', [InvitationController::class, 'show']);

    // Health check
    Route::get('/health', fn () => response()->json(['status' => 'ok', 'service' => 'organizer-api']));

    // Authenticated API routes (Sanctum)
    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/auth/logout', [AuthController::class, 'logout']);
        Route::get('/auth/me', [AuthController::class, 'me']);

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
});
