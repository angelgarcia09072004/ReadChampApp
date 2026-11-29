<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Auth;

class AuthenticatedSessionController extends Controller
{
    /**
     * Handle an incoming authentication request.
     */
    public function store(LoginRequest $request): JsonResponse
    {
        // 1. Run the role-based rules we just defined in LoginRequest
        $request->authenticate();

        // 2. Get the authenticated user
        $user = Auth::user();

        // 3. Return a JSON response for the Mobile App
        return response()->json([
            'message' => 'Login successful',
            'user' => $user
        ]);
    }

    /**
     * Destroy an authenticated session.
     */
    public function destroy(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();

        return response()->json(['message' => 'Logged out successfully']);
    }
}
