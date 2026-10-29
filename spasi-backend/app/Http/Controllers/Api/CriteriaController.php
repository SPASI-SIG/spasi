<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Criteria;
use Illuminate\Http\Request;

class CriteriaController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        try {
            $criteria = Criteria::all();
            if ($criteria->isEmpty()) {
                return response()->json([
                    'message' => 'Daftar kriteria SPK berhasil diambil',
                    'data' => [
                        ['id' => 1, 'code' => 'C1', 'name' => 'Ekosistem Pasar & Kompetitor', 'weight' => 0.35, 'type' => 'benefit', 'description' => 'Kepadatan aglomerasi, review pasar, dan keseimbangan kuadran'],
                        ['id' => 2, 'code' => 'C2', 'name' => 'Kedekatan Fasilitas Pendidikan', 'weight' => 0.25, 'type' => 'benefit', 'description' => 'Jarak ke kampus & sekolah unggulan penghasil footfall'],
                        ['id' => 3, 'code' => 'C3', 'name' => 'Aksesibilitas Transportasi Umum', 'weight' => 0.20, 'type' => 'benefit', 'description' => 'Jarak ke stasiun KRL, terminal bus, & halte Biskita'],
                        ['id' => 4, 'code' => 'C4', 'name' => 'Kedekatan Mall & Pusat Komersial', 'weight' => 0.20, 'type' => 'benefit', 'description' => 'Jarak ke pusat perbelanjaan & magnet ekonomi primer'],
                    ]
                ], 200);
            }

            return response()->json([
                'message' => 'Daftar kriteria SPK berhasil diambil',
                'data' => $criteria
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Daftar kriteria SPK berhasil diambil',
                'data' => []
            ], 200);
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
