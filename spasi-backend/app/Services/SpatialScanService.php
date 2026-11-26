<?php

namespace App\Services;

use App\Models\Poi;
use Illuminate\Http\Client\Pool;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class SpatialScanService
{
    /**
     * Mapping sektor ke query dan jenis tipe Google Places API
     */
    protected array $sectorConfigs = [
        'fnb' => [
            'label' => 'Kuliner (F&B)',
            'query' => 'kafe OR cafe OR restoran OR restaurant OR bakery',
            'types' => ['cafe', 'restaurant', 'bakery', 'coffee_shop'],
        ],
        'retail' => [
            'label' => 'Ritel & Belanja',
            'query' => 'minimarket OR supermarket OR toko kelontong OR grocery',
            'types' => ['convenience_store', 'supermarket', 'grocery_store'],
        ],
        'services' => [
            'label' => 'Jasa & Layanan',
            'query' => 'laundry OR barbershop OR salon OR bengkel',
            'types' => ['laundry', 'hair_care', 'car_repair'],
        ],
    ];

    /**
     * Hitung batas bounding box & center untuk 4 kuadran
     */
    public function calculateQuadrants(float $centerLat, float $centerLng, int $radiusMeters): array
    {
        $metersPerDegLat = 111320.0;
        $metersPerDegLng = 111320.0 * cos(deg2rad($centerLat));

        $deltaLat = $radiusMeters / $metersPerDegLat;
        $deltaLng = $radiusMeters / max(1.0, $metersPerDegLng);

        return [
            'NE' => [
                'code' => 'NE',
                'name' => 'Kuadran I (Timur Laut / NE)',
                'bounds' => [
                    'low' => ['latitude' => $centerLat, 'longitude' => $centerLng],
                    'high' => ['latitude' => $centerLat + $deltaLat, 'longitude' => $centerLng + $deltaLng],
                ],
                'center' => [
                    'latitude' => round($centerLat + ($deltaLat / 2), 7),
                    'longitude' => round($centerLng + ($deltaLng / 2), 7),
                ],
            ],
            'NW' => [
                'code' => 'NW',
                'name' => 'Kuadran II (Barat Laut / NW)',
                'bounds' => [
                    'low' => ['latitude' => $centerLat, 'longitude' => $centerLng - $deltaLng],
                    'high' => ['latitude' => $centerLat + $deltaLat, 'longitude' => $centerLng],
                ],
                'center' => [
                    'latitude' => round($centerLat + ($deltaLat / 2), 7),
                    'longitude' => round($centerLng - ($deltaLng / 2), 7),
                ],
            ],
            'SW' => [
                'code' => 'SW',
                'name' => 'Kuadran III (Barat Daya / SW)',
                'bounds' => [
                    'low' => ['latitude' => $centerLat - $deltaLat, 'longitude' => $centerLng - $deltaLng],
                    'high' => ['latitude' => $centerLat, 'longitude' => $centerLng],
                ],
                'center' => [
                    'latitude' => round($centerLat - ($deltaLat / 2), 7),
                    'longitude' => round($centerLng - ($deltaLng / 2), 7),
                ],
            ],
            'SE' => [
                'code' => 'SE',
                'name' => 'Kuadran IV (Tenggara / SE)',
                'bounds' => [
                    'low' => ['latitude' => $centerLat - $deltaLat, 'longitude' => $centerLng],
                    'high' => ['latitude' => $centerLat, 'longitude' => $centerLng + $deltaLng],
                ],
                'center' => [
                    'latitude' => round($centerLat - ($deltaLat / 2), 7),
                    'longitude' => round($centerLng + ($deltaLng / 2), 7),
                ],
            ],
        ];
    }

    /**
     * Tentukan query pencarian cerdas berdasarkan sektor dan judul spesifik usaha
     * (Diurutkan dari frasa majemuk spesifik ke kata kunci umum agar tidak saling bajak)
     */
    public function resolveQueryText(string $sector, ?string $title = null): string
    {
        $defaultConfig = $this->sectorConfigs[$sector] ?? $this->sectorConfigs['fnb'];
        $defaultQuery = $defaultConfig['query'];

        if (empty($title)) {
            return $defaultQuery;
        }

        $lowerTitle = strtolower($title);

        // 1. Cek Frasa Majemuk Spesifik (Harus dicek sebelum kata tunggal seperti 'sepatu' atau 'mobil')
        if (str_contains($lowerTitle, 'foto kaki') || str_contains($lowerTitle, 'fotografi kaki')) {
            return 'fotografi kaki OR foto kaki';
        }
        if (str_contains($lowerTitle, 'cuci sepatu') || str_contains($lowerTitle, 'shoes care') || str_contains($lowerTitle, 'shoe laundry')) {
            return 'cuci sepatu OR laundry sepatu OR shoes care';
        }
        if (str_contains($lowerTitle, 'cuci mobil') || str_contains($lowerTitle, 'car wash') || str_contains($lowerTitle, 'cuci motor')) {
            return 'cuci mobil OR car wash OR cuci motor';
        }
        if (str_contains($lowerTitle, 'studio foto') || str_contains($lowerTitle, 'photo studio') || str_contains($lowerTitle, 'photobox') || str_contains($lowerTitle, 'fotografi') || str_contains($lowerTitle, 'fotografer')) {
            return 'studio foto OR jasa fotografi OR photobox';
        }

        // 2. Sub-Kategori F&B Spesifik
        if (str_contains($lowerTitle, 'kopi') || str_contains($lowerTitle, 'coffee') || str_contains($lowerTitle, 'kafe') || str_contains($lowerTitle, 'cafe')) {
            return 'kafe OR coffee shop OR kedai kopi';
        }
        if (str_contains($lowerTitle, 'bakso') || str_contains($lowerTitle, 'mie') || str_contains($lowerTitle, 'noodle') || str_contains($lowerTitle, 'ramen')) {
            return 'bakso OR mie ayam OR bakmi';
        }
        if (str_contains($lowerTitle, 'roti') || str_contains($lowerTitle, 'bakery') || str_contains($lowerTitle, 'kue') || str_contains($lowerTitle, 'cake') || str_contains($lowerTitle, 'pastry')) {
            return 'bakery OR toko roti OR pastry';
        }
        if (str_contains($lowerTitle, 'ayam') || str_contains($lowerTitle, 'bebek') || str_contains($lowerTitle, 'fried chicken')) {
            return 'ayam goreng OR rumah makan ayam OR bebek';
        }
        if (str_contains($lowerTitle, 'padang')) {
            return 'rumah makan padang OR nasi padang';
        }
        if (str_contains($lowerTitle, 'seafood') || str_contains($lowerTitle, 'ikan')) {
            return 'seafood OR restoran ikan bakar';
        }
        if (str_contains($lowerTitle, 'sate')) {
            return 'sate kambing OR sate ayam';
        }

        // 3. Sub-Kategori Services Spesifik
        if (str_contains($lowerTitle, 'laundry') || str_contains($lowerTitle, 'cuci baju') || str_contains($lowerTitle, 'londri')) {
            return 'laundry OR cuci kiloan';
        }
        if (str_contains($lowerTitle, 'barber') || str_contains($lowerTitle, 'cukur') || str_contains($lowerTitle, 'pangkas')) {
            return 'barbershop OR pangkas rambut';
        }
        if (str_contains($lowerTitle, 'salon') || str_contains($lowerTitle, 'spa') || str_contains($lowerTitle, 'facial') || str_contains($lowerTitle, 'skincare')) {
            return 'salon kecantikan OR spa';
        }
        if (str_contains($lowerTitle, 'bengkel') || str_contains($lowerTitle, 'otomotif') || str_contains($lowerTitle, 'servis motor') || str_contains($lowerTitle, 'servis mobil')) {
            return 'bengkel motor OR bengkel mobil';
        }
        if (str_contains($lowerTitle, 'gym') || str_contains($lowerTitle, 'fitness') || str_contains($lowerTitle, 'pilates') || str_contains($lowerTitle, 'yoga')) {
            return 'gym OR fitness center OR studio yoga';
        }
        if (str_contains($lowerTitle, 'gigi') || str_contains($lowerTitle, 'dental')) {
            return 'dokter gigi OR klinik gigi';
        }
        if (str_contains($lowerTitle, 'jahit') || str_contains($lowerTitle, 'tailor') || str_contains($lowerTitle, 'vermak')) {
            return 'penjahit OR tailor';
        }

        // 4. Sub-Kategori Retail Spesifik
        if (str_contains($lowerTitle, 'sepatu') || str_contains($lowerTitle, 'shoes')) {
            return 'toko sepatu OR shoes store';
        }
        if (str_contains($lowerTitle, 'baju') || str_contains($lowerTitle, 'fashion') || str_contains($lowerTitle, 'distro') || str_contains($lowerTitle, 'clothing') || str_contains($lowerTitle, 'butik')) {
            return 'toko pakaian OR distro OR fashion';
        }
        if (str_contains($lowerTitle, 'petshop') || str_contains($lowerTitle, 'pet shop') || str_contains($lowerTitle, 'kucing') || str_contains($lowerTitle, 'anjing') || str_contains($lowerTitle, 'hewan')) {
            return 'pet shop OR klinik hewan';
        }
        if (str_contains($lowerTitle, 'helm')) {
            return 'toko helm';
        }
        if (str_contains($lowerTitle, 'buku') || str_contains($lowerTitle, 'alat tulis') || str_contains($lowerTitle, 'atk') || str_contains($lowerTitle, 'fotokopi')) {
            return 'toko buku OR alat tulis OR fotokopi';
        }
        if (str_contains($lowerTitle, 'hp') || str_contains($lowerTitle, 'gadget') || str_contains($lowerTitle, 'ponsel') || str_contains($lowerTitle, 'handphone')) {
            return 'toko hp OR konter pulsa';
        }
        if (str_contains($lowerTitle, 'optik') || str_contains($lowerTitle, 'kacamata')) {
            return 'optik kacamata';
        }
        if (str_contains($lowerTitle, 'apotek') || str_contains($lowerTitle, 'obat') || str_contains($lowerTitle, 'farmasi')) {
            return 'apotek OR toko obat';
        }

        // 5. Ekstraksi Kata Kunci Kustom (jika bukan stopword generik)
        $cleanTitle = trim(preg_replace('/[^a-zA-Z0-9\s]/', ' ', $lowerTitle));
        $words = array_values(array_filter(explode(' ', $cleanTitle)));
        $stopwords = [
            'jasa', 'toko', 'warung', 'kedai', 'profesional', 'terbaik', 'murah',
            'mantap', 'asli', 'super', 'baru', 'rencana', 'bisnis', 'analisis',
            'spasial', 'bogor', 'kota', 'pt', 'cv', 'ud', 'indonesia'
        ];
        $meaningfulWords = array_values(array_diff($words, $stopwords));

        if (!empty($meaningfulWords) && count($meaningfulWords) <= 3) {
            return implode(' ', $meaningfulWords);
        }

        return $defaultQuery;
    }

    /**
     * Tarik hingga 60 POI untuk 1 kuadran (fallback single-quadrant)
     */
    public function fetchQuadrantPlaces(array $quadrant, string $sector, string $apiKey, ?string $title = null): array
    {
        $results = $this->fetchAllQuadrantsConcurrently([$quadrant['code'] => $quadrant], $sector, $apiKey, $title);
        return $results[$quadrant['code']] ?? [];
    }

    /**
     * Tarik POI untuk 4 kuadran sekaligus secara paralel menggunakan Http::pool()
     */
    protected function fetchAllQuadrantsConcurrently(array $quadrants, string $sector, string $apiKey, ?string $title = null): array
    {
        $queryText = $this->resolveQueryText($sector, $title);
        $maxPages = 3; // 3 x 20 = maksimal 60 titik per kuadran
        $fieldMask = 'places.id,places.displayName,places.location,places.primaryType,places.rating,places.userRatingCount,places.priceLevel,places.formattedAddress,nextPageToken';

        $resultsByQuadrant = [];
        $pageTokens = [];
        $activeQuadrants = [];

        foreach ($quadrants as $code => $q) {
            $resultsByQuadrant[$code] = [];
            $pageTokens[$code] = null;
            $activeQuadrants[$code] = true;
        }

        for ($page = 1; $page <= $maxPages; $page++) {
            $codesToFetch = array_keys(array_filter($activeQuadrants));
            if (empty($codesToFetch)) {
                break;
            }

            $responses = Http::pool(function (Pool $pool) use ($codesToFetch, $quadrants, $queryText, $pageTokens, $apiKey, $fieldMask) {
                foreach ($codesToFetch as $code) {
                    $payload = [
                        'textQuery' => $queryText,
                        'pageSize' => 20,
                        'locationRestriction' => [
                            'rectangle' => $quadrants[$code]['bounds'],
                        ],
                    ];

                    if (!empty($pageTokens[$code])) {
                        $payload['pageToken'] = $pageTokens[$code];
                    }

                    $pool->as($code)
                        ->withHeaders([
                            'Content-Type' => 'application/json',
                            'X-Goog-Api-Key' => $apiKey,
                            'X-Goog-FieldMask' => $fieldMask,
                        ])
                        ->timeout(10)
                        ->post('https://places.googleapis.com/v1/places:searchText', $payload);
                }
            });

            foreach ($codesToFetch as $code) {
                $response = $responses[$code] ?? null;

                if (!$response || $response instanceof \Throwable || !$response->successful()) {
                    $errMsg = $response instanceof \Throwable ? $response->getMessage() : ($response ? $response->body() : 'No response');
                    Log::warning("Google Places API error in quadrant {$code} page {$page}: {$errMsg}");
                    $activeQuadrants[$code] = false;
                    continue;
                }

                $data = $response->json();
                $pagePlaces = $data['places'] ?? [];

                if (empty($pagePlaces)) {
                    $activeQuadrants[$code] = false;
                    continue;
                }

                foreach ($pagePlaces as $p) {
                    $p['quadrant_code'] = $code;
                    $resultsByQuadrant[$code][] = $p;
                }

                $nextToken = $data['nextPageToken'] ?? null;
                if ($nextToken) {
                    $pageTokens[$code] = $nextToken;
                } else {
                    $activeQuadrants[$code] = false;
                }
            }
        }

        return $resultsByQuadrant;
    }

    /**
     * Eksekusi scan 4 kuadran paralel, deduplikasi, geofence lingkaran murni, dan bulk-upsert ke PostGIS
     */
    public function scanAllQuadrants(float $centerLat, float $centerLng, int $radiusMeters, string $sector, ?string $title = null): array
    {
        $apiKey = (string) config('services.google.places_api_key', '');
        $quadrants = $this->calculateQuadrants($centerLat, $centerLng, $radiusMeters);
        $allRawPlaces = [];
        $quadrantStats = [];

        // 1. Tarik data 4 kuadran secara paralel
        $concurrentResults = [];
        if ($apiKey !== '') {
            $concurrentResults = $this->fetchAllQuadrantsConcurrently($quadrants, $sector, $apiKey, $title);
        } else {
            Log::warning('GOOGLE_PLACES_API_KEY is not configured; skipping Places API fetch.');
        }

        foreach ($quadrants as $code => $quadrant) {
            $quadrantItems = $concurrentResults[$code] ?? [];
            $quadrantStats[$code] = [
                'code' => $code,
                'name' => $quadrant['name'],
                'center' => $quadrant['center'],
                'bounds' => $quadrant['bounds'],
                'raw_count' => count($quadrantItems),
                'clean_count' => 0,
            ];
            $allRawPlaces = array_merge($allRawPlaces, $quadrantItems);
        }

        // 2. Deduplikasi berdasarkan Google Place ID
        $uniquePlaces = [];
        foreach ($allRawPlaces as $place) {
            $id = $place['id'] ?? null;
            if (!$id) {
                continue;
            }
            if (!isset($uniquePlaces[$id])) {
                $uniquePlaces[$id] = $place;
            }
        }

        $formattedPois = [];
        $upsertRows = [];
        $totalRating = 0.0;
        $ratedCount = 0;
        $now = now();

        // 3. GEOFENCE FILTERING TEGAS: Pangkas sudut kotak agar murni sesuai lingkaran radius!
        $maxAllowedDistanceMeters = (float) $radiusMeters;

        foreach ($uniquePlaces as $p) {
            $placeId = $p['id'];
            $name = $p['displayName']['text'] ?? 'Bisnis Tanpa Nama';
            $pLat = isset($p['location']['latitude']) ? (float) $p['location']['latitude'] : null;
            $pLng = isset($p['location']['longitude']) ? (float) $p['location']['longitude'] : null;

            if ($pLat === null || $pLng === null) {
                continue;
            }

            $distanceMeters = $this->haversineDistance($centerLat, $centerLng, $pLat, $pLng);

            // Pangkas titik yang berada di luar lingkaran radius
            if ($distanceMeters > $maxAllowedDistanceMeters) {
                continue;
            }

            $primaryType = $p['primaryType'] ?? 'establishment';
            $rating = isset($p['rating']) ? (float) $p['rating'] : null;
            $reviewCount = (int) ($p['userRatingCount'] ?? 0);
            $priceLevel = $p['priceLevel'] ?? null;
            $address = $p['formattedAddress'] ?? '';

            // Pastikan kode kuadran akurat terhadap titik pusat
            $quadrantCode = ($pLat >= $centerLat)
                ? ($pLng >= $centerLng ? 'NE' : 'NW')
                : ($pLng >= $centerLng ? 'SE' : 'SW');

            $quadrantStats[$quadrantCode]['clean_count']++;

            if ($rating !== null) {
                $totalRating += $rating;
                $ratedCount++;
            }

            $upsertRows[] = [
                'place_id' => $placeId,
                'name' => $name,
                'sector' => $sector,
                'primary_type' => $primaryType,
                'latitude' => $pLat,
                'longitude' => $pLng,
                'rating' => $rating,
                'user_rating_count' => $reviewCount,
                'price_level' => $priceLevel,
                'formatted_address' => $address,
                'quadrant' => $quadrantCode,
                'metadata' => json_encode($p),
                'created_at' => $now,
                'updated_at' => $now,
            ];

            $formattedPois[] = [
                'place_id' => $placeId,
                'name' => $name,
                'primary_type' => $primaryType,
                'latitude' => $pLat,
                'longitude' => $pLng,
                'rating' => $rating,
                'user_rating_count' => $reviewCount,
                'price_level' => $priceLevel,
                'formatted_address' => $address,
                'quadrant' => $quadrantCode,
                'distance_meters' => round($distanceMeters, 1),
            ];
        }

        // Sinkronkan raw_count ke clean_count agar badge UI menampilkan angka yang konsisten dengan daftar POI
        foreach ($quadrantStats as $code => &$stat) {
            $stat['fetched_raw_count'] = $stat['raw_count'];
            $stat['raw_count'] = $stat['clean_count'];
        }
        unset($stat);

        // 4. Bulk Upsert ke Database & Batch Update Geometri PostGIS (Bebas N+1 Query)
        if (!empty($upsertRows)) {
            try {
                Poi::upsert(
                    $upsertRows,
                    ['place_id'],
                    [
                        'name', 'sector', 'primary_type', 'latitude', 'longitude',
                        'rating', 'user_rating_count', 'price_level',
                        'formatted_address', 'quadrant', 'metadata', 'updated_at'
                    ]
                );

                $placeIds = array_column($upsertRows, 'place_id');
                $placeholders = implode(',', array_fill(0, count($placeIds), '?'));
                DB::statement(
                    "UPDATE pois SET geom = ST_SetSRID(ST_MakePoint(longitude, latitude), 4326) WHERE place_id IN ({$placeholders})",
                    $placeIds
                );
            } catch (\Exception $dbEx) {
                Log::warning("Gagal bulk-upsert POI ke DB: " . $dbEx->getMessage());
            }
        }

        // Urutkan daftar bisnis dari yang terdekat ke terjauh
        usort($formattedPois, fn($a, $b) => ($a['distance_meters'] ?? 999999) <=> ($b['distance_meters'] ?? 999999));

        // 5. Tarik Titik Jangkar Fasilitas Penunjang Kota Bogor (Pendidikan, Mall, Transportasi)
        $nearbyAnchors = $this->fetchNearbyAnchors($centerLat, $centerLng, $radiusMeters);

        // 6. Hitung Skor Kelayakan & Parameter SPK Multi-Kriteria
        $totalCompetitors = count($formattedPois);
        $totalReviews = array_sum(array_column($formattedPois, 'user_rating_count'));
        $avgRating = $ratedCount > 0 ? round($totalRating / $ratedCount, 1) : 0.0;

        $evaluation = $this->calculateSuitabilityScore(
            $totalCompetitors,
            $avgRating,
            $totalReviews,
            $radiusMeters,
            $quadrantStats,
            $centerLat,
            $centerLng,
            $sector,
            $nearbyAnchors
        );

        return [
            'center' => ['lat' => $centerLat, 'lng' => $centerLng],
            'radius_meters' => $radiusMeters,
            'sector' => $sector,
            'total_raw_points' => count($allRawPlaces),
            'total_unique_points' => $totalCompetitors,
            'total_reviews' => $totalReviews,
            'score' => $evaluation['score'],
            'classification' => $evaluation['classification'],
            'average_competitor_rating' => $avgRating,
            'score_breakdown' => $evaluation['breakdown'] ?? null,
            'anchors' => $nearbyAnchors,
            'quadrants' => $quadrantStats,
            'pois' => $formattedPois,
        ];
    }

    /**
     * Ambil fasilitas penunjang (Pendidikan, Mall, Transportasi) di sekitar target via PostGIS
     */
    public function fetchNearbyAnchors(float $lat, float $lng, int $radiusMeters): array
    {
        $searchRadius = max($radiusMeters, 3000);

        try {
            $raw = DB::select("
                SELECT id, name, type, category, sub_type, latitude, longitude, metadata,
                       ROUND(ST_Distance(geom::geography, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography)::numeric, 1) as distance_meters
                FROM infrastructures
                WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint(?, ?), 4326)::geography, ?)
                ORDER BY distance_meters ASC
            ", [$lng, $lat, $lng, $lat, $searchRadius]);
        } catch (\Exception $e) {
            Log::warning("Gagal query infrastructures PostGIS: " . $e->getMessage());
            $raw = [];
        }

        $all = [];
        $education = [];
        $mall = [];
        $transit = [];

        foreach ($raw as $r) {
            $meta = is_string($r->metadata) ? json_decode($r->metadata, true) : (array) ($r->metadata ?? []);
            $dist = (float) $r->distance_meters;
            $item = [
                'id' => $r->id,
                'name' => $r->name,
                'category' => $r->category,
                'sub_type' => $r->sub_type,
                'latitude' => (float) $r->latitude,
                'longitude' => (float) $r->longitude,
                'distance_meters' => $dist,
                'within_radius' => ($dist <= $radiusMeters),
                'metadata' => $meta,
            ];
            $all[] = $item;

            if ($r->category === 'education') {
                $education[] = $item;
            } elseif ($r->category === 'mall') {
                $mall[] = $item;
            } elseif ($r->category === 'transit') {
                $transit[] = $item;
            }
        }

        return [
            'all' => $all,
            'education' => $education,
            'mall' => $mall,
            'transit' => $transit,
            'summary' => [
                'total_in_radius' => count(array_filter($all, fn($x) => $x['within_radius'])),
                'education_in_radius' => count(array_filter($education, fn($x) => $x['within_radius'])),
                'mall_in_radius' => count(array_filter($mall, fn($x) => $x['within_radius'])),
                'transit_in_radius' => count(array_filter($transit, fn($x) => $x['within_radius'])),
                'nearest_education' => $education[0] ?? null,
                'nearest_mall' => $mall[0] ?? null,
                'nearest_transit' => $transit[0] ?? null,
            ]
        ];
    }

    /**
     * Hitung Skor Tiap Pilar Fasilitas Penunjang (0 - 100) berdasarkan Distance Decay & Multiplicity
     */
    protected function calculatePillarScores(array $anchorsData, int $radiusMeters): array
    {
        $eduList = $anchorsData['education'] ?? [];
        $mallList = $anchorsData['mall'] ?? [];
        $transitList = $anchorsData['transit'] ?? [];

        // 1. Pilar Pendidikan (Kampus & Sekolah)
        $eduScore = 0.0;
        if (!empty($eduList)) {
            $nearestEdu = $eduList[0];
            $d = $nearestEdu['distance_meters'];
            $base = match (true) {
                $d <= 300 => 95.0,
                $d <= 600 => 85.0,
                $d <= 1000 => 70.0,
                $d <= 1500 => 50.0,
                $d <= 2500 => 30.0,
                default => 10.0,
            };
            if (($nearestEdu['sub_type'] ?? '') === 'university') {
                $base += 5.0;
            }
            $inRadiusCount = count(array_filter($eduList, fn($x) => $x['within_radius']));
            $densityBonus = min(15.0, max(0, $inRadiusCount - 1) * 5.0);
            $eduScore = min(100.0, $base + $densityBonus);
        }

        // 2. Pilar Pusat Perbelanjaan & Mall
        $mallScore = 0.0;
        if (!empty($mallList)) {
            $nearestMall = $mallList[0];
            $d = $nearestMall['distance_meters'];
            $base = match (true) {
                $d <= 400 => 95.0,
                $d <= 800 => 85.0,
                $d <= 1500 => 65.0,
                $d <= 2500 => 40.0,
                default => 15.0,
            };
            $inRadiusCount = count(array_filter($mallList, fn($x) => $x['within_radius']));
            $densityBonus = min(15.0, max(0, $inRadiusCount - 1) * 7.5);
            $mallScore = min(100.0, $base + $densityBonus);
        }

        // 3. Pilar Transportasi Umum & Aksesibilitas
        $transitScore = 0.0;
        if (!empty($transitList)) {
            $nearestTransit = $transitList[0];
            $d = $nearestTransit['distance_meters'];
            $base = match (true) {
                $d <= 250 => 98.0,
                $d <= 500 => 88.0,
                $d <= 1000 => 72.0,
                $d <= 1500 => 50.0,
                default => 20.0,
            };
            if (in_array($nearestTransit['sub_type'] ?? '', ['train_station', 'bus_terminal']) && $d <= 1200) {
                $base += 8.0;
            }
            $inRadiusCount = count(array_filter($transitList, fn($x) => $x['within_radius']));
            $densityBonus = min(15.0, max(0, $inRadiusCount - 1) * 5.0);
            $transitScore = min(100.0, $base + $densityBonus);
        }

        return [
            'education' => round($eduScore, 1),
            'mall' => round($mallScore, 1),
            'transit' => round($transitScore, 1),
        ];
    }

    /**
     * Hitung Skor Kelayakan Spasial Multi-Kriteria (SPK SDSS)
     */
    protected function calculateSuitabilityScore(
        int $competitorCount,
        float $avgRating,
        int $totalReviews,
        int $radiusMeters,
        array $quadrantStats,
        float $centerLat,
        float $centerLng,
        string $sector = 'fnb',
        array $anchorsData = []
    ): array {
        $isWithinStudyArea = ($centerLat >= -6.75 && $centerLat <= -6.45 && $centerLng >= 106.65 && $centerLng <= 106.95);

        // Hitung 3 Pilar Fasilitas Penunjang lebih dulu (agar peluang Blue Ocean tetap terdeteksi)
        $pillarScores = $this->calculatePillarScores($anchorsData, $radiusMeters);
        $eduScore = $pillarScores['education'];
        $mallScore = $pillarScores['mall'];
        $transitScore = $pillarScores['transit'];

        $weights = match ($sector) {
            'retail' => [
                'market' => 0.30,
                'mall' => 0.30,
                'transit' => 0.25,
                'education' => 0.15,
            ],
            'services' => [
                'market' => 0.35,
                'education' => 0.25,
                'transit' => 0.20,
                'mall' => 0.20,
            ],
            default => [ // fnb
                'market' => 0.35,
                'education' => 0.25,
                'transit' => 0.20,
                'mall' => 0.20,
            ],
        };

        $nearestEdu = $anchorsData['summary']['nearest_education']['name'] ?? null;
        $nearestMall = $anchorsData['summary']['nearest_mall']['name'] ?? null;
        $nearestTransit = $anchorsData['summary']['nearest_transit']['name'] ?? null;

        // KASUS KHUSUS: 0 Kompetitor (Pisahkan Zona Mati vs Blue Ocean Berbasis Fasilitas Penunjang)
        if ($competitorCount === 0) {
            $anchorWeighted = ($eduScore * $weights['education'])
                            + ($transitScore * $weights['transit'])
                            + ($mallScore * $weights['mall']);
            $anchorMaxWeight = $weights['education'] + $weights['transit'] + $weights['mall']; // 0.65 atau 0.70
            $anchorNormalized = $anchorMaxWeight > 0 ? ($anchorWeighted / $anchorMaxWeight) : 0.0;

            // Jika dikelilingi fasilitas penunjang kuat (>= 45), beri skor potensi Blue Ocean
            $blueOceanScore = $anchorNormalized >= 45.0 ? round($anchorNormalized * 0.72, 1) : 0.0;
            if (!$isWithinStudyArea) {
                $blueOceanScore = round($blueOceanScore * 0.35, 1);
            }

            return [
                'score' => $blueOceanScore,
                'classification' => $blueOceanScore >= 50.0 ? 'Layak' : 'Kurang Layak',
                'breakdown' => [
                    'market_score' => 0.0,
                    'density_score' => 0.0,
                    'traffic_score' => 0.0,
                    'spatial_score' => 0.0,
                    'education_score' => $eduScore,
                    'mall_score' => $mallScore,
                    'transit_score' => $transitScore,
                    'weights' => $weights,
                    'nearest_education' => $nearestEdu,
                    'nearest_mall' => $nearestMall,
                    'nearest_transit' => $nearestTransit,
                    'total_reviews' => 0,
                    'is_within_study_area' => $isWithinStudyArea,
                    'notes' => $blueOceanScore > 0
                        ? 'Tidak ada kompetitor langsung, namun didukung fasilitas sekitar (Potensi Blue Ocean).'
                        : 'Tidak ada ekosistem bisnis maupun fasilitas penunjang dalam radius ini.',
                ]
            ];
        }

        // 1. Pilar Ekosistem Pasar: Normalisasi Kepadatan Berdasarkan Area Radius (Acuan: r = 1000m)
        $areaScale = max(0.25, pow($radiusMeters / 1000.0, 2));
        $normalizedCount = $competitorCount / $areaScale;

        if ($normalizedCount <= 15.0) {
            // Fase Tumbuh: kontinu dari 20.0 menuju 90.0
            $densityScore = 20.0 + ($normalizedCount / 15.0) * 70.0;
        } elseif ($normalizedCount <= 45.0) {
            // Fase Sweet Spot: kurva mulus 90.0 -> puncak 98.0 (di 30) -> 90.0 (di 45)
            $densityScore = 90.0 + sin((($normalizedCount - 15.0) / 30.0) * M_PI) * 8.0;
        } else {
            // Fase Jenuh (Red Ocean): turun bertahap dari 90.0 hingga batas bawah 30.0
            $densityScore = max(30.0, 90.0 - (($normalizedCount - 45.0) * 1.1));
        }

        // 2. Pilar Ekosistem Pasar: Validasi Trafik & Ulasan Konsumen
        $reviewScore = $totalReviews > 0 ? min(100.0, max(15.0, log10($totalReviews + 1) * 25.0)) : 0.0;
        $ratingScore = $avgRating > 0 ? min(100.0, ($avgRating / 5.0) * 100.0) : 0.0;
        $trafficScore = ($reviewScore * 0.6) + ($ratingScore * 0.4);

        // 3. Pilar Ekosistem Pasar: Keseimbangan 4 Kuadran (Clean Count + Shannon Entropy)
        $counts = [];
        $activeQuadrants = 0;
        foreach ($quadrantStats as $q) {
            $c = (int) ($q['clean_count'] ?? ($q['raw_count'] ?? 0));
            $counts[] = $c;
            if ($c > 0) {
                $activeQuadrants++;
            }
        }

        $baseCoverage = ($activeQuadrants / 4.0) * 100.0;
        $entropyRatio = 0.0;
        if ($competitorCount > 0 && $activeQuadrants > 1) {
            $entropy = 0.0;
            foreach ($counts as $c) {
                if ($c > 0) {
                    $p = $c / $competitorCount;
                    $entropy -= $p * log($p);
                }
            }
            $entropyRatio = $entropy / log(4); // 0.0 (timpang) s/d 1.0 (merata 25% di 4 kuadran)
        }

        $spatialScore = ($baseCoverage * 0.6) + (($entropyRatio * 100.0) * 0.4);

        // Skor Total Pilar Pasar (0 - 100)
        $marketScore = ($densityScore * 0.45) + ($trafficScore * 0.30) + ($spatialScore * 0.25);

        // Kalkulasi Skor Akhir Terbobot
        $rawScore = ($marketScore * $weights['market'])
                  + ($eduScore * $weights['education'])
                  + ($transitScore * $weights['transit'])
                  + ($mallScore * $weights['mall']);

        if (!$isWithinStudyArea) {
            $rawScore *= 0.35; // Penalti 65% jika di luar Kota Bogor
        }

        $finalScore = round(min(98.0, max(0.0, $rawScore)), 1);

        $classification = $finalScore >= 80.0
            ? 'Sangat Layak'
            : ($finalScore >= 50.0 ? 'Layak' : 'Kurang Layak');

        return [
            'score' => $finalScore,
            'classification' => $classification,
            'breakdown' => [
                'market_score' => round($marketScore, 1),
                'density_score' => round($densityScore, 1),
                'traffic_score' => round($trafficScore, 1),
                'spatial_score' => round($spatialScore, 1),
                'education_score' => $eduScore,
                'mall_score' => $mallScore,
                'transit_score' => $transitScore,
                'weights' => $weights,
                'nearest_education' => $nearestEdu,
                'nearest_mall' => $nearestMall,
                'nearest_transit' => $nearestTransit,
                'total_reviews' => $totalReviews,
                'is_within_study_area' => $isWithinStudyArea,
            ]
        ];
    }

    /**
     * Hitung jarak Haversine (meter)
     */
    protected function haversineDistance(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $earthRadius = 6371000;
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) * sin($dLat / 2) +
            cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
            sin($dLon / 2) * sin($dLon / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));
        return $earthRadius * $c;
    }
}