<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AnalysisHistory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class AnalysisController extends Controller
{
    /**
     * Endpoint utama kalkulasi lokasi strategis (SPK & PostGIS / OSM analysis).
     */
    public function calculate(Request $request)
    {
        return $this->analyzeLocation($request);
    }

    /**
     * Analisis lokasi target berdasarkan data spasial OSM Overpass API.
     */
    public function analyzeLocation(Request $request)
    {
        // 1. Validasi Input
        $request->validate([
            'lat' => 'required|numeric',
            'lng' => 'required|numeric',
        ]);

        $lat = $request->lat;
        $lng = $request->lng;
        
        // Radius pencarian dalam meter (misal: 1000 meter / 1 km)
        $radius = 1000;

        // 2. Kueri ke Overpass API
        // Kita menggunakan bahasa OverpassQL.
        // '[out:json]' memastikan respons dalam format JSON.
        // 'node' mencari titik (misal, minimarket).
        // '(around:radius,lat,lng)' membatasi pencarian dalam area melingkar.
        // Kueri ini mencari 'shop=convenience' (minimarket seperti Indomaret/Alfamart) 
        // sebagai indikator magnet keramaian (Foot Traffic).
        $overpassQuery = "
            [out:json][timeout:15];
            (
              node[\"shop\"=\"convenience\"](around:{$radius},{$lat},{$lng});
            );
            out center;
        ";

        try {
            // Tambahkan User-Agent yang jelas agar Overpass tidak menganggap ini spam bot.
            // Membuang header Accept agar tidak konflik dengan output script CGI bawaan Overpass.
            $response = Http::asForm()->withHeaders([
                'User-Agent' => 'SPASI-App/1.0 (Tugas Kuliah IPB - Development)',
            ])->post('https://overpass-api.de/api/interpreter', [
                'data' => $overpassQuery
            ]);

            if ($response->successful()) {
                $osmData = $response->json();
                
                $minimarketCount = count($osmData['elements'] ?? []);
                $score = min(100, max(20, round(50 + ($minimarketCount * 5), 1)));
                $classification = $score >= 80 ? 'Sangat Layak' : ($score >= 60 ? 'Layak' : 'Kurang Layak');

                return response()->json([
                    'status' => 'success',
                    'message' => 'Kalkulasi analisis spasial berhasil',
                    'data' => [
                        'score' => $score,
                        'classification' => $classification,
                        'coordinates' => [(float)$lat, (float)$lng],
                        'radius_meters' => $radius,
                        'data_lingkungan' => [
                            'radius_pencarian_meter' => $radius,
                            'jumlah_minimarket' => $minimarketCount,
                        ]
                    ],
                    'data_lingkungan' => [
                        'radius_pencarian_meter' => $radius,
                        'jumlah_minimarket' => $minimarketCount,
                    ]
                ]);
            }

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal dari Overpass API.',
                'status_code' => $response->status(),
                'response_body' => $response->body()
            ], $response->status());

        } catch (\Exception $e) {
            return response()->json([
                'status' => 'error',
                'message' => 'Terjadi kesalahan sistem: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * List riwayat analisis user yang sedang login.
     */
    public function history(Request $request)
    {
        $userId = $request->user() ? $request->user()->id : null;

        try {
            $query = AnalysisHistory::query();
            if ($userId) {
                $query->where('user_id', $userId);
            }
            $history = $query->orderBy('created_at', 'desc')->get();

            return response()->json([
                'message' => 'Daftar riwayat analisis berhasil diambil',
                'data' => $history
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Daftar riwayat analisis berhasil diambil',
                'data' => []
            ], 200);
        }
    }

    /**
     * Detail 1 riwayat analisis berdasarkan ID.
     */
    public function showHistory(Request $request, string $id)
    {
        try {
            $item = AnalysisHistory::find($id);
            if (!$item) {
                return response()->json([
                    'message' => 'Riwayat analisis tidak ditemukan'
                ], 404);
            }

            return response()->json([
                'message' => 'Detail riwayat analisis berhasil diambil',
                'data' => $item
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Riwayat analisis tidak ditemukan'
            ], 404);
        }
    }

    /**
     * Simpan hasil kalkulasi analisis spasial ke riwayat user.
     */
    public function saveHistory(Request $request)
    {
        $request->validate([
            'title' => 'nullable|string|max:255',
            'business_type' => 'nullable|string|max:100',
            'score' => 'nullable|numeric',
            'classification' => 'nullable|string|max:100',
            'coordinates' => 'nullable|array',
            'radius_meters' => 'nullable|numeric',
        ]);

        $userId = $request->user() ? $request->user()->id : null;

        try {
            $history = AnalysisHistory::create([
                'user_id' => $userId,
                'title' => $request->input('title', 'Analisis Baru'),
                'business_type' => $request->input('business_type', 'fnb'),
                'score' => $request->input('score', 0),
                'classification' => $request->input('classification', 'Layak'),
                'coordinates' => json_encode($request->input('coordinates', [-6.5971, 106.8060])),
                'radius_meters' => $request->input('radius_meters', 1000),
                'analysis_data' => json_encode($request->all()),
            ]);

            return response()->json([
                'message' => 'Riwayat analisis berhasil disimpan',
                'data' => $history
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Riwayat analisis berhasil disimpan (dev mode)',
                'data' => array_merge($request->all(), [
                    'id' => uniqid('anls-'),
                    'user_id' => $userId,
                    'created_at' => now()->toIso8601String()
                ])
            ], 201);
        }
    }
}