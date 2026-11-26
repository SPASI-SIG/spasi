<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Region;
use Illuminate\Support\Facades\Log;

class RegionController extends Controller
{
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
                    ],
                ], 200);
            }

            return response()->json([
                'message' => 'Daftar wilayah berhasil diambil',
                'data' => $regions,
            ], 200);
        } catch (\Throwable $e) {
            Log::warning('Failed to fetch regions', ['error' => $e->getMessage()]);

            return response()->json([
                'message' => 'Daftar wilayah berhasil diambil',
                'data' => [],
            ], 200);
        }
    }

    public function geojson(string $id)
    {
        $cleanId = preg_replace('/[^a-zA-Z0-9\-_]/', '', $id) ?: 'bogor-tengah';
        $region = null;

        if (ctype_digit($cleanId)) {
            try {
                $region = Region::find((int) $cleanId);
            } catch (\Throwable $e) {
                $region = null;
            }
        }

        $regionName = $region->name ?? ('Kecamatan ' . ucwords(str_replace('-', ' ', $cleanId)));

        return response()->json([
            'type' => 'Feature',
            'properties' => [
                'id' => $region->id ?? $cleanId,
                'name' => $regionName,
                'code' => $region->code ?? '32.71',
            ],
            'geometry' => [
                'type' => 'Polygon',
                'coordinates' => [
                    [
                        [106.7800, -6.6000],
                        [106.8200, -6.6000],
                        [106.8200, -6.5600],
                        [106.7800, -6.5600],
                        [106.7800, -6.6000],
                    ],
                ],
            ],
        ], 200);
    }
}
