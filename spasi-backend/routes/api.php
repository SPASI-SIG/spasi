<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\HomeController;
use App\Http\Controllers\Api\RegionController;
use App\Http\Controllers\Api\PoiController;
use App\Http\Controllers\Api\CriteriaController;
use App\Http\Controllers\Api\AnalysisController;
use App\Http\Controllers\Api\AiController;

/*
|--------------------------------------------------------------------------
| Public Routes (Tidak butuh token / Guest friendly)
|--------------------------------------------------------------------------
*/
Route::prefix('v1')->group(function () {

    // Autentikasi Publik
    Route::prefix('auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login'])->name('login');
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    });

    // Overview Beranda (Public fallback jika belum login)
    Route::get('/home/overview', [HomeController::class, 'overview']);

    // Wilayah (Frontend butuh ini di awal untuk render peta Bogor dasar)
    Route::prefix('regions')->group(function () {
        Route::get('/', [RegionController::class, 'index']); // List kecamatan/kelurahan
        Route::get('/{id}/geojson', [RegionController::class, 'geojson']); // Data poligon wilayah
    });

    // Kriteria SPK (Opsional publik jika user non-login boleh melihat parameter)
    Route::get('/criteria', [CriteriaController::class, 'index']);

    // POI & Ekstraksi Data Spasial
    Route::prefix('pois')->group(function () {
        Route::get('/', [PoiController::class, 'index']); // Ambil data POI
        Route::post('/sync', [PoiController::class, 'syncFromOverpass']); // Tarik & update data dari OSM
    });

    // Analisis Spasial 4 Kuadran
    Route::prefix('analysis')->group(function () {
        Route::post('/scan-quadrants', [AnalysisController::class, 'scanQuadrants']);
        Route::post('/calculate', [AnalysisController::class, 'calculate']);
        Route::get('/history', [AnalysisController::class, 'history']);
        Route::get('/history/{id}', [AnalysisController::class, 'showHistory']);
    });

    // Konsultasi AI (Bisa diakses langsung dari dashboard)
    Route::prefix('ai')->group(function () {
        Route::post('/insights', [AiController::class, 'generateInsight']);
    });
});

/*
|--------------------------------------------------------------------------
| Protected Routes (Wajib Login / Bawa Token)
|--------------------------------------------------------------------------
*/
Route::prefix('v1')->middleware('auth:sanctum')->group(function () {

    // Autentikasi Pengguna
    Route::prefix('auth')->group(function () {
        Route::get('/me', [AuthController::class, 'me']); // Ambil profil user
        Route::post('/logout', [AuthController::class, 'logout']);
    });

    // Simpan riwayat khusus user yang login
    Route::prefix('analysis')->group(function () {
        Route::post('/history', [AnalysisController::class, 'saveHistory']);
    });

    // Kriteria SPK (Admin/Pengaturan khusus)
    Route::prefix('criteria')->group(function () {
        Route::post('/', [CriteriaController::class, 'store']);
        Route::put('/{id}', [CriteriaController::class, 'update']);
        Route::delete('/{id}', [CriteriaController::class, 'destroy']);
    });
});
