<?php

namespace App\Http\Middleware;

use App\Models\AdminAuditLog;
use App\Support\AdminAccess;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAdminOAuth
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $check = AdminAccess::validateAdminOAuthToken($user);

        if (!$check['valid']) {
            AdminAuditLog::record(
                $user?->email ?? 'unknown',
                'auth.denied',
                'admin_api',
                $request->path(),
                ($check['code'] === 'admin_unauthorized') ? 'critical' : 'warning',
                [
                    'code' => $check['code'],
                    'reason' => $check['reason'],
                    'provider' => $check['provider'],
                ],
                $request
            );

            return response()->json([
                'code' => $check['code'],
                'message' => $check['reason'],
            ], 403);
        }

        $request->attributes->set('admin_provider', $check['provider']);
        $request->attributes->set('admin_subject', $check['subject']);

        return $next($request);
    }
}
