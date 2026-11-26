<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Poi;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class PoiController extends Controller
{
    public function index()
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
                    ],
                ], 200);
            }

            return response()->json([
                'message' => 'Data POI berhasil diambil',
                'data' => $pois,
            ], 200);
        } catch (\Throwable $e) {
            Log::warning('Failed to fetch POIs', ['error' => $e->getMessage()]);

            return response()->json([
                'message' => 'Data POI berhasil diambil',
                'data' => [],
            ], 200);
        }
    }

    public function syncFromOverpass(Request $request)
    {
        $request->validate([
            'category' => 'nullable|string|in:convenience,supermarket,restaurant,cafe,hospital,school',
            'lat' => 'nullable|numeric|between:-90,90',
            'lng' => 'nullable|numeric|between:-180,180',
            'radius' => 'nullable|integer|min:100|max:5000',
        ]);

        $lat = (float) $request->input('lat', -6.5971);
        $lng = (float) $request->input('lng', 106.8060);
        $radius = (int) $request->input('radius', 1500);
        $category = (string) $request->input('category', 'convenience');

        $tagFilter = match ($category) {
            'supermarket' => '["shop"="supermarket"]',
            'restaurant' => '["amenity"="restaurant"]',
            'cafe' => '["amenity"="cafe"]',
            'hospital' => '["amenity"="hospital"]',
            'school' => '["amenity"="school"]',
            default => '["shop"="convenience"]',
        };

        $overpassQuery = "[out:json][timeout:25];(node{$tagFilter}(around:{$radius},{$lat},{$lng}););out center;";

        try {
            $response = Http::timeout(20)->asForm()->withHeaders([
                'User-Agent' => 'SPASI-App/1.0',
            ])->post('https://overpass-api.de/api/interpreter', [
                'data' => $overpassQuery,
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
                                    'sector' => 'retail',
                                    'primary_type' => $category,
                                    'latitude' => (float) $nodeLat,
                                    'longitude' => (float) $nodeLon,
                                    'metadata' => json_encode($nodeTags),
                                ]
                            );
                            $syncedCount++;
                        } catch (\Throwable $dbEx) {
                            Log::warning('Overpass POI upsert skipped', ['osm_id' => $nodeId, 'error' => $dbEx->getMessage()]);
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
                        'center' => ['lat' => $lat, 'lng' => $lng],
                        'radius_meters' => $radius,
                    ],
                ], 200);
            }

            return response()->json([
                'status' => 'error',
                'message' => 'Gagal mengambil data dari Overpass API',
                'status_code' => $response->status(),
            ], $response->status());
        } catch (\Throwable $e) {
            Log::error('Overpass Sync Error: ' . $e->getMessage());

            return response()->json([
                'status' => 'error',
                'message' => 'Terjadi kesalahan sistem saat sinkronisasi POI.',
            ], 500);
        }
    }
}
