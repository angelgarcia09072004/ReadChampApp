<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;

class RegisteredUserController extends Controller
{
    /**
     * Handle an incoming registration request.
     */
    public function store(Request $request)
    {
        // 1. VALIDATION (Ensure 'role' is required)
        $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'lowercase', 'email', 'max:255', 'unique:'.User::class],
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'role' => ['required', 'string'], // This catches 'student', 'parent', or 'teacher'
        ]);

        // 2. CREATE (Save the role to HeidiSQL)
        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role,
            'points' => 0,
            'level' => 1,
        ]);

        event(new Registered($user));

        Auth::login($user);

        // 3. RETURN JSON (This stops the "Route dashboard not found" error)
        return response()->json([
            'message' => 'Account created!',
            'user' => $user
        ], 201);
    }
}
