<?php

namespace App\Http\Middleware;

use App\Models\AppSetting;
use App\Support\AdminAccess;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureAppAvailable
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if ($user && $user->isSuspended()) {
            $user->currentAccessToken()?->delete();
            return response()->json([
                'code' => 'account_suspended',
                'message' => $user->suspended_reason ?: 'Your account has been suspended by the administrator.',
            ], 403);
        }

        $maintenance = AppSetting::getValue('maintenance_mode');
        if (!empty($maintenance['enabled']) && (!$user || !AdminAccess::isAdminEmail($user->email))) {
            return response()->json([
                'code' => 'maintenance_mode',
                'message' => (string) ($maintenance['message'] ?? 'Scheduled maintenance is in progress.'),
            ], 503);
        }

        return $next($request);
    }
}
