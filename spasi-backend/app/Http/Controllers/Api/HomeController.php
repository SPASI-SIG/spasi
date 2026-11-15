<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AnalysisHistory;
use App\Models\Poi;
use Illuminate\Http\Request;

class HomeController extends Controller
{
    /**
     * Endpoint ringkasan dasbor beranda SPASI (/v1/home/overview)
     */
    public function overview(Request $request)
    {
        $user = auth('sanctum')->user() ?? $request->user();

        // 1. Ambil riwayat analisis terbaru (scope per user jika login, atau guest records)
        $historyQuery = AnalysisHistory::query();
        if ($user) {
            $historyQuery->where('user_id', $user->id);
        } else {
            $historyQuery->whereNull('user_id');
        }
        $recentAnalyses = $historyQuery->orderBy('created_at', 'desc')->take(6)->get();

        $formattedAnalyses = [];
        $totalScore = 0;
        $totalArea = 0;
        $totalRadius = 0;
        $classCounts = [
            'sangat_layak' => 0,
            'layak' => 0,
            'kurang_layak' => 0,
        ];
        $sectorMap = [
            'fnb' => ['count' => 0, 'totalScore' => 0],
            'retail' => ['count' => 0, 'totalScore' => 0],
            'services' => ['count' => 0, 'totalScore' => 0],
        ];

        foreach ($recentAnalyses as $item) {
            $coords = is_array($item->coordinates)
                ? $item->coordinates
                : (is_string($item->coordinates) ? json_decode($item->coordinates, true) : null);

            if (!$coords && $item->latitude && $item->longitude) {
                $coords = [(float)$item->latitude, (float)$item->longitude];
            }

            if (!$coords) {
                $coords = [-6.5971, 106.8060];
            }

            $score = (float)$item->score;
            $radius = (int)($item->radius_meters ?: 1000);
            $sector = $item->business_type ?: 'fnb';

            $totalScore += $score;
            $totalRadius += $radius;
            $area = pi() * pow($radius / 1000, 2);
            $totalArea += $area;

            if ($item->classification === 'Sangat Layak') {
                $classCounts['sangat_layak']++;
            } elseif ($item->classification === 'Kurang Layak') {
                $classCounts['kurang_layak']++;
            } else {
                $classCounts['layak']++;
            }

            if (isset($sectorMap[$sector])) {
                $sectorMap[$sector]['count']++;
                $sectorMap[$sector]['totalScore'] += $score;
            }

            $formattedAnalyses[] = [
                'analysis_id' => 'anls-' . $item->id,
                'title' => $item->title,
                'address' => $item->address ?: 'Kota Bogor, Jawa Barat',
                'business_type' => $sector,
                'coordinates' => $coords,
                'radius_meters' => $radius,
                'score' => $score,
                'classification' => $item->classification ?: 'Layak',
                'image_url' => $item->image_url ?: '/images/mock/cafe-pajajaran.jpg',
                'created_at' => $item->created_at ? $item->created_at->toIso8601String() : now()->toIso8601String(),
            ];
        }

        $analysesCount = count($formattedAnalyses);
        $averageScore = $analysesCount > 0 ? round($totalScore / $analysesCount, 1) : null;
        $lastAnalysisAt = $formattedAnalyses[0]['created_at'] ?? null;

        $stats = [
            'total_analyses' => $analysesCount,
            'average_score' => $averageScore,
            'sangat_layak_count' => $classCounts['sangat_layak'],
            'last_analysis_at' => $lastAnalysisAt,
        ];

        $kpi = [
            'classification_counts' => $classCounts,
            'sector_distribution' => [
                'fnb' => [
                    'count' => $sectorMap['fnb']['count'],
                    'avg_score' => $sectorMap['fnb']['count'] > 0 ? round($sectorMap['fnb']['totalScore'] / $sectorMap['fnb']['count'], 1) : 0,
                ],
                'retail' => [
                    'count' => $sectorMap['retail']['count'],
                    'avg_score' => $sectorMap['retail']['count'] > 0 ? round($sectorMap['retail']['totalScore'] / $sectorMap['retail']['count'], 1) : 0,
                ],
                'services' => [
                    'count' => $sectorMap['services']['count'],
                    'avg_score' => $sectorMap['services']['count'] > 0 ? round($sectorMap['services']['totalScore'] / $sectorMap['services']['count'], 1) : 0,
                ],
            ],
            'total_coverage_km2' => round($totalArea, 1),
            'average_radius_meters' => $analysesCount > 0 ? (int)round($totalRadius / $analysesCount) : 1000,
            'decision_readiness_score' => $analysesCount > 0
                ? (int)round((($classCounts['sangat_layak'] + $classCounts['layak']) / $analysesCount) * 100)
                : 0,
        ];

        // Format user
        $userData = [
            'id' => $user ? (string)$user->id : 'guest',
            'name' => $user ? $user->name : 'Pengguna SPASI',
            'email' => $user ? $user->email : 'user@spasi.local',
            'created_at' => $user && $user->created_at ? $user->created_at->toIso8601String() : now()->toIso8601String(),
        ];

        return response()->json([
            'status' => 'success',
            'message' => 'Ringkasan beranda berhasil diambil',
            'data' => [
                'user' => $userData,
                'stats' => $stats,
                'recent_analyses' => $formattedAnalyses,
                'recent_ai_sessions' => [],
                'kpi' => $kpi,
            ]
        ], 200);
    }
}

