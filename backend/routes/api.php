<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\SpeechController;


require __DIR__.'/auth.php';

Route::post('/speech/evaluate', [SpeechController::class, 'evaluate']);
Route::post('/complete-game', function (Request $request) {
    $user = $request->user();

    $user->increment('points', 10);

    \App\Models\Progress::create([
        'user_id' => $user->id,
        'level_id' => $request->level_id,
        'game_type' => $request->game_type,
        'is_completed' => true
    ]);

    return response()->json(['message' => 'Points added!', 'new_total' => $user->points]);
});
