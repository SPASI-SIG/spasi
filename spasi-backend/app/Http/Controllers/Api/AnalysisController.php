<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AnalysisHistory;
use App\Services\SpatialScanService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class AnalysisController extends Controller
{
    protected SpatialScanService $scanService;

    public function __construct(SpatialScanService $scanService)
    {
        $this->scanService = $scanService;
    }

    public function scanQuadrants(Request $request)
    {
        $request->validate([
            'lat' => 'required|numeric|between:-90,90',
            'lng' => 'required|numeric|between:-180,180',
            'radius' => 'nullable|integer|min:250|max:5000',
            'sector' => 'nullable|string|in:fnb,retail,services',
            'title' => 'nullable|string|max:255',
            'save' => 'nullable|boolean',
        ]);

        $lat = (float) $request->input('lat');
        $lng = (float) $request->input('lng');
        $radius = (int) $request->input('radius', 1000);
        $sector = (string) $request->input('sector', 'fnb');
        $title = trim((string) $request->input('title', 'Analisis Spasial ' . strtoupper($sector)));
        if ($title === '') {
            $title = 'Analisis Spasial ' . strtoupper($sector);
        }
        $shouldSave = $request->boolean('save', true);

        try {
            $scanResult = $this->scanService->scanAllQuadrants($lat, $lng, $radius, $sector, $title);

            $savedHistory = null;
            if ($shouldSave) {
                $user = auth('sanctum')->user() ?? $request->user();
                $savedHistory = AnalysisHistory::create([
                    'user_id' => $user ? $user->id : null,
                    'title' => $title,
                    'address' => "Area Sekitar ({$lat}, {$lng})",
                    'business_type' => $sector,
                    'latitude' => $lat,
                    'longitude' => $lng,
                    'radius_meters' => $radius,
                    'score' => $scanResult['score'],
                    'classification' => $scanResult['classification'],
                    'image_url' => '/images/mock/cafe-pajajaran.jpg',
                    'quadrants_summary' => json_encode($scanResult['quadrants']),
                    'kpi_data' => json_encode([
                        'total_unique' => $scanResult['total_unique_points'],
                        'avg_rating' => $scanResult['average_competitor_rating'],
                    ]),
                    'raw_response' => json_encode($scanResult),
                ]);

                DB::statement(
                    'UPDATE analysis_histories SET geom = ST_SetSRID(ST_MakePoint(?, ?), 4326) WHERE id = ?',
                    [$lng, $lat, $savedHistory->id]
                );
            }

            return response()->json([
                'status' => 'success',
                'message' => 'Analisis spasial 4 kuadran berhasil dilakukan',
                'data' => array_merge($scanResult, [
                    'analysis_id' => $savedHistory ? 'anls-' . $savedHistory->id : null,
                    'history_id' => $savedHistory ? $savedHistory->id : null,
                ]),
            ], 200);
        } catch (\Throwable $e) {
            Log::error('Spatial scan failed', ['error' => $e->getMessage()]);

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal menjalankan analisis 4 kuadran. Silakan coba lagi.',
            ], 500);
        }
    }

    public function calculate(Request $request)
    {
        return $this->scanQuadrants($request);
    }

    public function history(Request $request)
    {
        $user = auth('sanctum')->user() ?? $request->user();
        $userId = $user ? $user->id : null;

        try {
            $query = AnalysisHistory::query();
            if ($userId) {
                $query->where('user_id', $userId);
            } else {
                $query->whereNull('user_id');
            }
            $history = $query->orderBy('created_at', 'desc')->get();

            $formatted = $history->map(function ($item) {
                return [
                    'analysis_id' => 'anls-' . $item->id,
                    'id' => $item->id,
                    'title' => $item->title,
                    'address' => $item->address ?: 'Kota Bogor',
                    'business_type' => $item->business_type ?: 'fnb',
                    'coordinates' => [(float) $item->latitude, (float) $item->longitude],
                    'radius_meters' => (int) $item->radius_meters,
                    'score' => (float) $item->score,
                    'classification' => $item->classification,
                    'image_url' => $item->image_url ?: '/images/mock/cafe-pajajaran.jpg',
                    'created_at' => $item->created_at ? $item->created_at->toIso8601String() : now()->toIso8601String(),
                ];
            });

            return response()->json([
                'message' => 'Daftar riwayat analisis berhasil diambil',
                'data' => $formatted,
            ], 200);
        } catch (\Throwable $e) {
            Log::warning('Failed to load analysis history', ['error' => $e->getMessage()]);

            return response()->json([
                'message' => 'Daftar riwayat analisis berhasil diambil',
                'data' => [],
            ], 200);
        }
    }

    public function showHistory(Request $request, string $id)
    {
        $numericId = str_starts_with($id, 'anls-') ? substr($id, 5) : $id;
        if (! ctype_digit((string) $numericId)) {
            return response()->json([
                'message' => 'Riwayat analisis tidak ditemukan',
            ], 404);
        }

        try {
            $item = AnalysisHistory::find((int) $numericId);
            if (! $item) {
                return response()->json([
                    'message' => 'Riwayat analisis tidak ditemukan',
                ], 404);
            }

            $user = auth('sanctum')->user() ?? $request->user();
            if ($item->user_id !== null && (! $user || $item->user_id !== $user->id)) {
                return response()->json([
                    'message' => 'Riwayat analisis tidak ditemukan',
                ], 404);
            }

            return response()->json([
                'message' => 'Detail riwayat analisis berhasil diambil',
                'data' => [
                    'analysis_id' => 'anls-' . $item->id,
                    'id' => $item->id,
                    'title' => $item->title,
                    'address' => $item->address,
                    'business_type' => $item->business_type,
                    'coordinates' => [(float) $item->latitude, (float) $item->longitude],
                    'radius_meters' => (int) $item->radius_meters,
                    'score' => (float) $item->score,
                    'classification' => $item->classification,
                    'image_url' => $item->image_url,
                    'raw_response' => is_string($item->raw_response) ? json_decode($item->raw_response, true) : $item->raw_response,
                    'created_at' => $item->created_at ? $item->created_at->toIso8601String() : now()->toIso8601String(),
                ],
            ], 200);
        } catch (\Throwable $e) {
            Log::warning('Failed to load analysis detail', ['id' => $id, 'error' => $e->getMessage()]);

            return response()->json([
                'message' => 'Riwayat analisis tidak ditemukan',
            ], 404);
        }
    }

    public function saveHistory(Request $request)
    {
        $request->validate([
            'title' => 'nullable|string|max:255',
            'business_type' => 'nullable|string|in:fnb,retail,services',
            'score' => 'nullable|numeric|between:0,100',
            'classification' => 'nullable|string|in:Sangat Layak,Layak,Kurang Layak',
            'coordinates' => 'nullable|array|size:2',
            'coordinates.0' => 'numeric|between:-90,90',
            'coordinates.1' => 'numeric|between:-180,180',
            'radius_meters' => 'nullable|integer|min:250|max:5000',
        ]);

        $userId = $request->user() ? $request->user()->id : null;
        $coords = $request->input('coordinates', [-6.5971, 106.8060]);
        $lat = (float) ($coords[0] ?? -6.5971);
        $lng = (float) ($coords[1] ?? 106.8060);

        try {
            $history = AnalysisHistory::create([
                'user_id' => $userId,
                'title' => trim((string) $request->input('title', 'Analisis Baru')) ?: 'Analisis Baru',
                'business_type' => $request->input('business_type', 'fnb'),
                'latitude' => $lat,
                'longitude' => $lng,
                'score' => (float) $request->input('score', 0),
                'classification' => $request->input('classification', 'Layak'),
                'radius_meters' => (int) $request->input('radius_meters', 1000),
            ]);

            DB::statement(
                'UPDATE analysis_histories SET geom = ST_SetSRID(ST_MakePoint(?, ?), 4326) WHERE id = ?',
                [$lng, $lat, $history->id]
            );

            return response()->json([
                'message' => 'Riwayat analisis berhasil disimpan',
                'data' => $history,
            ], 201);
        } catch (\Throwable $e) {
            Log::error('Failed to save analysis history', ['error' => $e->getMessage()]);

            return response()->json([
                'message' => 'Gagal menyimpan riwayat analisis. Silakan coba lagi.',
            ], 500);
        }
    }
}
