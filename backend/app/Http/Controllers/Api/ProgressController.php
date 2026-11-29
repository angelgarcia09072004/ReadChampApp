<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class ProgressController extends Controller
{
    public function store(Request $request) {
    $user = $request->user();
    // Logic to add points
    $user->increment('points', 10);
    // Save progress record
    return response()->json(['message' => 'Points awarded!', 'total_points' => $user->points]);
}
}
