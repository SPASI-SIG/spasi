<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class AnalysisController extends Controller
{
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

                return response()->json([
                    'status' => 'success',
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
}