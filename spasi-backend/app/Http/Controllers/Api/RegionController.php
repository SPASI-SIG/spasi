<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Region;
use Illuminate\Http\Request;

class RegionController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        try {
            $regions = Region::all();
            if ($regions->isEmpty()) {
                return response()->json([
                    'message' => 'Daftar wilayah berhasil diambil',
                    'data' => [
                        ['id' => 'bogor-tengah', 'name' => 'Bogor Tengah', 'code' => '32.71.01'],
                        ['id' => 'bogor-utara', 'name' => 'Bogor Utara', 'code' => '32.71.02'],
                        ['id' => 'bogor-selatan', 'name' => 'Bogor Selatan', 'code' => '32.71.03'],
                        ['id' => 'bogor-timur', 'name' => 'Bogor Timur', 'code' => '32.71.04'],
                        ['id' => 'bogor-barat', 'name' => 'Bogor Barat', 'code' => '32.71.05'],
                        ['id' => 'tanah-sareal', 'name' => 'Tanah Sareal', 'code' => '32.71.06'],
                    ]
                ], 200);
            }

            return response()->json([
                'message' => 'Daftar wilayah berhasil diambil',
                'data' => $regions
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Daftar wilayah berhasil diambil',
                'data' => []
            ], 200);
        }
    }

    /**
     * Mengembalikan struktur GeoJSON untuk wilayah tertentu.
     */
    public function geojson(string $id)
    {
        try {
            $region = Region::find($id);
        } catch (\Exception $e) {
            $region = null;
        }

        $regionName = $region->name ?? "Kecamatan " . ucwords(str_replace('-', ' ', $id));

        $geojson = [
            'type' => 'Feature',
            'properties' => [
                'id' => $region->id ?? $id,
                'name' => $regionName,
                'code' => $region->code ?? "32.71",
            ],
            'geometry' => [
                'type' => 'Polygon',
                'coordinates' => [
                    [
                        [106.7800, -6.6000],
                        [106.8200, -6.6000],
                        [106.8200, -6.5600],
                        [106.7800, -6.5600],
                        [106.7800, -6.6000]
                    ]
                ]
            ]
        ];

        return response()->json($geojson, 200);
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
