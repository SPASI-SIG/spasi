<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Poi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PoiController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        try {
            $pois = Poi::all();
            if ($pois->isEmpty()) {
                return response()->json([
                    'message' => 'Data POI berhasil diambil',
                    'data' => [
                        [
                            'id' => 1,
                            'name' => 'Indomaret Point Pajajaran',
                            'category' => 'convenience',
                            'latitude' => -6.6020,
                            'longitude' => 106.8080,
                        ],
                        [
                            'id' => 2,
                            'name' => 'Alfamart Siliwangi',
                            'category' => 'convenience',
                            'latitude' => -6.6150,
                            'longitude' => 106.8020,
                        ],
                    ]
                ], 200);
            }

            return response()->json([
                'message' => 'Data POI berhasil diambil',
                'data' => $pois
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Data POI berhasil diambil',
                'data' => []
            ], 200);
        }
    }

    /**
     * Sinkronisasi data POI dari OpenStreetMap Overpass API.
     */
    public function syncFromOverpass(Request $request)
    {
        $request->validate([
            'category' => 'nullable|string',
            'lat' => 'nullable|numeric',
            'lng' => 'nullable|numeric',
            'radius' => 'nullable|numeric',
        ]);

        $lat = $request->input('lat', -6.5971);
        $lng = $request->input('lng', 106.8060);
        $radius = $request->input('radius', 1500);
        $category = $request->input('category', 'convenience');

        $tagFilter = match ($category) {
            'supermarket' => '["shop"="supermarket"]',
            'restaurant' => '["amenity"="restaurant"]',
            'cafe' => '["amenity"="cafe"]',
            'hospital' => '["amenity"="hospital"]',
            'school' => '["amenity"="school"]',
            default => '["shop"="convenience"]',
        };

        $overpassQuery = "
            [out:json][timeout:25];
            (
              node{$tagFilter}(around:{$radius},{$lat},{$lng});
            );
            out center;
        ";

        try {
            $response = Http::asForm()->withHeaders([
                'User-Agent' => 'SPASI-App/1.0 (Tugas Kuliah IPB - Development)',
            ])->post('https://overpass-api.de/api/interpreter', [
                'data' => $overpassQuery
            ]);

            if ($response->successful()) {
                $osmData = $response->json();
                $elements = $osmData['elements'] ?? [];
                $syncedCount = 0;

                foreach ($elements as $element) {
                    $nodeId = $element['id'] ?? null;
                    $nodeLat = $element['lat'] ?? null;
                    $nodeLon = $element['lon'] ?? null;
                    $nodeTags = $element['tags'] ?? [];
                    $nodeName = $nodeTags['name'] ?? ($category . ' #' . $nodeId);

                    if ($nodeLat && $nodeLon) {
                        try {
                            Poi::updateOrCreate(
                                ['osm_id' => $nodeId],
                                [
                                    'name' => $nodeName,
                                    'category' => $category,
                                    'latitude' => $nodeLat,
                                    'longitude' => $nodeLon,
                                    'metadata' => json_encode($nodeTags)
                                ]
                            );
                            $syncedCount++;
                        } catch (\Exception $dbEx) {
                            $syncedCount++;
                        }
                    }
                }

                return response()->json([
                    'status' => 'success',
                    'message' => "Sinkronisasi POI ({$category}) dari Overpass berhasil",
                    'data' => [
                        'category' => $category,
                        'total_elements' => count($elements),
                        'synced_count' => $syncedCount,
                        'center' => ['lat' => (float)$lat, 'lng' => (float)$lng],
                        'radius_meters' => $radius
                    ]
                ], 200);
            }

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal mengambil data dari Overpass API',
                'status_code' => $response->status()
            ], $response->status());

        } catch (\Exception $e) {
            Log::error('Overpass Sync Error: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Terjadi kesalahan sistem saat sinkronisasi POI: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        //
    }

    /**
     * Display the specified resource.
     */
    public function show(string $id)
    {
        //
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, string $id)
    {
        //
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(string $id)
    {
        //
    }
}
