<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\RegionController;
use App\Http\Controllers\Api\PoiController;
use App\Http\Controllers\Api\CriteriaController;
use App\Http\Controllers\Api\AnalysisController;
use App\Http\Controllers\Api\AiController;

/*
|--------------------------------------------------------------------------
| Public Routes (Tidak butuh token)
|--------------------------------------------------------------------------
*/
Route::prefix('v1')->group(function () {

    // Autentikasi Publik
    Route::prefix('auth')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);
    });

    // Wilayah (Frontend butuh ini di awal untuk render peta Bogor dasar)
    Route::prefix('regions')->group(function () {
        Route::get('/', [RegionController::class, 'index']); // List kecamatan/kelurahan
        Route::get('/{id}/geojson', [RegionController::class, 'geojson']); // Data poligon wilayah
    });

    // Kriteria SPK (Opsional publik jika user non-login boleh melihat parameter)
    Route::get('/criteria', [CriteriaController::class, 'index']);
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

    // Kriteria SPK (Admin/Pengaturan khusus)
    Route::prefix('criteria')->group(function () {
        Route::post('/', [CriteriaController::class, 'store']); // Tambah kriteria (misal: jarak aman pesaing)
        Route::put('/{id}', [CriteriaController::class, 'update']); // Ubah bobot kriteria
        Route::delete('/{id}', [CriteriaController::class, 'destroy']);
    });

    // POI & OpenStreetMap Overpass (Data Spasial PostGIS)
    Route::prefix('pois')->group(function () {
        Route::get('/', [PoiController::class, 'index']); // Ambil data POI di radius tertentu
        Route::post('/sync', [PoiController::class, 'syncFromOverpass']); // Tarik & update data dari OSM
    });

    // CORE FEATURE: Analisis & Sistem Pendukung Keputusan (SPK)
    Route::prefix('analysis')->group(function () {
        // Endpoint utama kalkulasi lokasi strategis
        Route::post('/calculate', [AnalysisController::class, 'calculate']);

        // Riwayat Analisis User
        Route::get('/history', [AnalysisController::class, 'history']); // List riwayat user
        Route::get('/history/{id}', [AnalysisController::class, 'showHistory']); // Detail 1 riwayat
        Route::post('/history', [AnalysisController::class, 'saveHistory']); // Simpan hasil kalkulasi
    });

    // Integrasi AI (Gemini)
    Route::prefix('ai')->group(function () {
        // Kirim hasil kalkulasi, kembalikan teks rekomendasi/insight bisnis
        Route::post('/insights', [AiController::class, 'generateInsight']);
    });

});
