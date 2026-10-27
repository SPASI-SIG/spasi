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
                        ['id' => 1, 'code' => 'C1', 'name' => 'Aksesibilitas Pejalan Kaki', 'weight' => 0.30, 'type' => 'benefit'],
                        ['id' => 2, 'code' => 'C2', 'name' => 'Kepadatan Kompetitor', 'weight' => 0.25, 'type' => 'cost'],
                        ['id' => 3, 'code' => 'C3', 'name' => 'Kedekatan Fasilitas Penunjang', 'weight' => 0.25, 'type' => 'benefit'],
                        ['id' => 4, 'code' => 'C4', 'name' => 'Kepadatan Penduduk', 'weight' => 0.20, 'type' => 'benefit'],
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
