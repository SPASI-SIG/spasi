<?php

use App\Http\Controllers\Api\AiController;
use App\Http\Controllers\Api\AnalysisController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CriteriaController;
use App\Http\Controllers\Api\HomeController;
use App\Http\Controllers\Api\PoiController;
use App\Http\Controllers\Api\RegionController;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', fn () => response()->json([
        'status' => 'ok',
        'service' => 'spasi-api',
        'timestamp' => now()->toIso8601String(),
    ]));

    Route::prefix('auth')->middleware('throttle:auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login'])->name('login');
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    });

    Route::get('/home/overview', [HomeController::class, 'overview']);

    Route::prefix('regions')->group(function () {
        Route::get('/', [RegionController::class, 'index']);
        Route::get('/{id}/geojson', [RegionController::class, 'geojson']);
    });

    Route::get('/criteria', [CriteriaController::class, 'index']);

    Route::prefix('pois')->group(function () {
        Route::get('/', [PoiController::class, 'index']);
    });

    Route::prefix('analysis')->group(function () {
        Route::post('/scan-quadrants', [AnalysisController::class, 'scanQuadrants'])->middleware('throttle:spatial-scan');
        Route::post('/calculate', [AnalysisController::class, 'calculate'])->middleware('throttle:spatial-scan');
        Route::get('/history', [AnalysisController::class, 'history']);
        Route::get('/history/{id}', [AnalysisController::class, 'showHistory']);
    });

    Route::prefix('ai')->middleware('throttle:ai-insights')->group(function () {
        Route::post('/insights', [AiController::class, 'generateInsight']);
    });
});

Route::prefix('v1')->middleware('auth:sanctum')->group(function () {
    Route::prefix('auth')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::patch('/me', [AuthController::class, 'updateProfile']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });

    Route::prefix('pois')->middleware('throttle:poi-sync')->group(function () {
        Route::post('/sync', [PoiController::class, 'syncFromOverpass']);
    });

    Route::prefix('analysis')->group(function () {
        Route::post('/history', [AnalysisController::class, 'saveHistory']);
    });
});
