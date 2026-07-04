<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureGuestWriteAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        if ($request->user()?->role !== 'guest') {
            return $next($request);
        }

        if ($request->isMethodSafe() || $this->isAllowedGuestWrite($request)) {
            return $next($request);
        }

        return response()->json(['message' => 'Demo guest access is read-only.'], 403);
    }

    private function isAllowedGuestWrite(Request $request): bool
    {
        if ($request->is('api/logout') && $request->isMethod('POST')) {
            return true;
        }

        if ($request->is('api/giving-records') && $request->isMethod('POST')) {
            return $request->input('type') === 'donation';
        }

        if ($request->is('api/ministries/*/join-requests') && $request->isMethod('POST')) {
            return true;
        }

        if ($request->is('api/prayer-requests') && $request->isMethod('POST')) {
            return true;
        }

        return false;
    }
}
