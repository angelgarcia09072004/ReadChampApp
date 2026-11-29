<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\LearningController;
use App\Http\Controllers\Api\ProgressController;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| contains the "web" middleware group. Now create something great!
|
*/

Route::get('/', function () {
    return ['Laravel' => app()->version()];
});

require __DIR__.'/auth.php';

Route::middleware(['auth:sanctum'])->group(function () {
    Route::get('/modules', [LearningController::class, 'index']);
    Route::post('/submit-activity', [ProgressController::class, 'store']);
    Route::get('/student-stats', [ProgressController::class, 'show']);
});

