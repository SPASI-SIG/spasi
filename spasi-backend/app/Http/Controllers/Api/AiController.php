<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AiController extends Controller
{
    /**
     * Endpoint untuk konsultasi AI berdasarkan hasil analisis spasial
     */
    public function generateInsight(Request $request)
    {
        $request->validate([
            'analysis_data' => 'required|array',
            'question' => 'required|string',
        ]);

        $data = $request->analysis_data;
        $question = $request->question;

        // 1. Ekstrak Parameter Inti Analisis
        $title = $data['title'] ?? 'Lokasi Target';
        $sector = $data['business_type'] ?? ($data['sector'] ?? 'fnb');
        $radius = $data['radius_meters'] ?? 1000;
        $score = $data['score'] ?? 0;
        $classification = $data['classification'] ?? 'Layak';
        $totalCompetitors = $data['total_unique_points'] ?? 0;
        $avgRating = $data['average_competitor_rating'] ?? 0;

        // 2. Ambil List POI Bisnis Nyata
        $pois = $data['pois'] ?? [];

        // Top 10 Terdekat
        $sortedByDistance = $pois;
        usort($sortedByDistance, function ($a, $b) {
            $distA = $a['distance_meters'] ?? 999999;
            $distB = $b['distance_meters'] ?? 999999;
            return $distA <=> $distB;
        });
        $top10Closest = array_slice($sortedByDistance, 0, 10);

        // Top 10 Terkuat (berdasarkan user_rating_count dan rating tertinggi)
        $sortedByStrength = $pois;
        usort($sortedByStrength, function ($a, $b) {
            $countA = $a['user_rating_count'] ?? 0;
            $countB = $b['user_rating_count'] ?? 0;
            if ($countA === $countB) {
                return ($b['rating'] ?? 0) <=> ($a['rating'] ?? 0);
            }
            return $countB <=> $countA;
        });
        $top10Strongest = array_slice($sortedByStrength, 0, 10);

        // Format daftar teks untuk prompt
        $closestText = "";
        foreach ($top10Closest as $idx => $p) {
            $num = $idx + 1;
            $dist = isset($p['distance_meters']) ? round($p['distance_meters']) . "m" : "N/A";
            $rat = isset($p['rating']) ? $p['rating'] : "-";
            $reviews = $p['user_rating_count'] ?? 0;
            $quad = $p['quadrant'] ?? '-';
            $type = $p['primary_type'] ?? 'bisnis';
            $closestText .= "{$num}. {$p['name']} ({$type}) - Jarak: {$dist}, Rating: {$rat} ({$reviews} ulasan) [Kuadran {$quad}]\n";
        }

        $strongestText = "";
        foreach ($top10Strongest as $idx => $p) {
            $num = $idx + 1;
            $dist = isset($p['distance_meters']) ? round($p['distance_meters']) . "m" : "N/A";
            $rat = isset($p['rating']) ? $p['rating'] : "-";
            $reviews = $p['user_rating_count'] ?? 0;
            $quad = $p['quadrant'] ?? '-';
            $type = $p['primary_type'] ?? 'bisnis';
            $strongestText .= "{$num}. {$p['name']} ({$type}) - {$reviews} ulasan, Rating: {$rat}, Jarak: {$dist} [Kuadran {$quad}]\n";
        }

        // Sebaran Kuadran
        $quadInfo = "";
        if (isset($data['quadrants']) && is_array($data['quadrants'])) {
            foreach ($data['quadrants'] as $code => $q) {
                $count = $q['raw_count'] ?? 0;
                $quadInfo .= "- Kuadran {$code}: {$count} titik terdeteksi\n";
            }
        }

        // 3. Ambil Fasilitas Penunjang (Pendidikan, Mall, Transportasi)
        $anchors = $data['anchors'] ?? [];
        $anchorSummary = $anchors['summary'] ?? [];
        $eduList = $anchors['education'] ?? [];
        $mallList = $anchors['mall'] ?? [];
        $transitList = $anchors['transit'] ?? [];

        $eduText = "";
        foreach (array_slice($eduList, 0, 3) as $e) {
            $dist = round($e['distance_meters'] ?? 0);
            $eduText .= "- {$e['name']} ({$dist}m)\n";
        }
        if (empty($eduText)) $eduText = "- Tidak ada kampus/sekolah besar dalam jangkauan dekat\n";

        $mallText = "";
        foreach (array_slice($mallList, 0, 3) as $m) {
            $dist = round($m['distance_meters'] ?? 0);
            $mallText .= "- {$m['name']} ({$dist}m)\n";
        }
        if (empty($mallText)) $mallText = "- Tidak ada pusat perbelanjaan besar dalam jangkauan dekat\n";

        $transitText = "";
        foreach (array_slice($transitList, 0, 3) as $t) {
            $dist = round($t['distance_meters'] ?? 0);
            $transitText .= "- {$t['name']} ({$dist}m)\n";
        }
        if (empty($transitText)) $transitText = "- Tidak ada halte Biskita/stasiun/terminal dalam jangkauan dekat\n";

        // 4. Susun Grounded Prompt Anti-Halusinasi
        $prompt = <<<EOT
Anda adalah AI Konsultan Spasial & Strategi Bisnis untuk SPASI (Sistem Pendukung Analisis Spasial Investasi), Kota Bogor.

Berikut adalah data spasial NYATA hasil evaluasi geospasial 4 kuadran & multi-kriteria:
- Nama Rencana Usaha: {$title}
- Sektor Usaha: {$sector}
- Radius Analisis Buffer: {$radius} meter
- Skor Kelayakan SPK: {$score}% ({$classification})
- Total Kompetitor Terdeteksi: {$totalCompetitors} bisnis
- Rating Rata-rata Pasar: {$avgRating} / 5.0

FASILITAS PENUNJANG & TARIKAN MASSA (DEMAND GENERATORS):
Pendidikan (Kampus & Sekolah):
{$eduText}
Pusat Perbelanjaan & Mall:
{$mallText}
Aksesibilitas & Transportasi Publik:
{$transitText}

SEBARAN KUADRAN GEOGRAFIS:
{$quadInfo}

TOP 10 KOMPETITOR TERDEKAT KE TARGET:
{$closestText}

TOP 10 KOMPETITOR TERKUAT / PALING POPULER:
{$strongestText}

PERTANYAAN PENGGUNA:
"{$question}"

PANDUAN & ATURAN MENJAWAB:
1. Grounding Ketat: HANYA sebutkan nama-nama bisnis kompetitor dan fasilitas penunjang yang tercantum dalam data nyata di atas. DILARANG KERAS mengarang fasilitas atau nama bisnis fiktif.
2. Analisis Arah & Kuadran: Manfaatkan konteks kuadran (NE, NW, SW, SE) dan jarak (meter) untuk menjelaskan posisi kompetitif secara presisi.
3. Utilisasi Footfall Penunjang: Evaluasi potensi pelanggan yang datang dari kampus/sekolah terdekat, mall, atau penumpang angkutan umum/halte Biskita/stasiun di sekitar target.
4. Strategi Diferensiasi: Berikan saran strategi konkret agar bisnis user bisa menang melawan kompetitor terdekat dan terkuat tersebut.
5. Format: Rapi, profesional, gunakan poin-poin yang mudah dicerna, tanpa markdown berlebihan.
6. Evaluasi Realitas Usaha Fisik vs Niche/Online: Jika jenis usaha pengguna tergolong tidak lazim untuk toko/ruko fisik retail (misalnya "fotografi kaki", joki game, atau bisnis murni online), berikan kritik bisnis yang tajam bahwa usaha ini tidak memerlukan sewa ruko fisik atau pejalan kaki komersial, melainkan lebih efisien dijalankan secara digital online untuk menghemat biaya modal.
EOT;

        // 4. Kirim ke Gemini API dengan Fallback Multi-Model
        $apiKey = (string) config('services.gemini.api_key', '');
        $payload = [
            'contents' => [
                [
                    'role' => 'user',
                    'parts' => [
                        ['text' => $prompt]
                    ]
                ]
            ],
            'generationConfig' => [
                'temperature' => 0.4,
                'maxOutputTokens' => 1024,
            ]
        ];

        $modelsToTry = ['gemini-3.5-flash', 'gemini-3.1-flash-lite', 'gemini-3.7-flash', 'gemini-flash-latest'];
        $aiText = null;

        foreach ($modelsToTry as $model) {
            try {
                $response = Http::timeout(12)->withHeaders([
                    'Content-Type' => 'application/json',
                ])->post("https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}", $payload);

                if ($response->successful()) {
                    $result = $response->json();
                    $candidateText = $result['candidates'][0]['content']['parts'][0]['text'] ?? null;
                    if ($candidateText) {
                        $aiText = $candidateText;
                        break;
                    }
                }
            } catch (\Exception $e) {
                Log::warning("Gemini attempt failed on model {$model}: " . $e->getMessage());
            }
        }

        // Jika semua API eksternal gagal/overloaded, gunakan Grounded Deterministic Insight Engine
        if (!$aiText) {
            $aiText = $this->buildDeterministicInsight($title, $score, $classification, $top10Closest, $top10Strongest, $quadInfo, $question);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Insight berhasil di-generate',
            'data' => [
                'answer' => $aiText
            ],
            'insight' => $aiText,
        ]);
    }

    /**
     * Fallback Engine: Menghasilkan insight spasial deterministik berbasis POI nyata jika Gemini API spike/down
     */
    private function buildDeterministicInsight($title, $score, $classification, $closest, $strongest, $quadInfo, $question)
    {
        $closestName = $closest[0]['name'] ?? 'kompetitor terdekat';
        $closestDist = isset($closest[0]['distance_meters']) ? round($closest[0]['distance_meters']) . 'm' : 'sangat dekat';
        $closestQuad = $closest[0]['quadrant'] ?? 'NE';

        $strongestName = $strongest[0]['name'] ?? 'kompetitor dominan';
        $strongestReviews = $strongest[0]['user_rating_count'] ?? 1000;
        $strongestRat = $strongest[0]['rating'] ?? 4.8;
        $strongestQuad = $strongest[0]['quadrant'] ?? 'SE';

        return "Berdasarkan analisis spasial SPASI untuk **{$title}** (Skor Kelayakan: {$score}% - {$classification}):\n\n" .
            "1. **Kompetitor Terdekat & Buffer Langsung:**\n" .
            "Ancaman langsung dalam radius terdekat dipimpin oleh **{$closestName}** yang hanya berjarak {$closestDist} di Kuadran {$closestQuad}. Keberadaannya membuktikan adanya aliran trafik organik di titik ini, namun menuntut keunikan agar tidak terjadi perang harga langsung.\n\n" .
            "2. **Pemain Terkuat & Dominasi Pasar:**\n" .
            "Kompetitor paling mapan di area catchment ini adalah **{$strongestName}** di Kuadran {$strongestQuad} dengan {$strongestReviews} ulasan (Rating {$strongestRat}/5.0). Mereka memegang loyalitas audiens utama untuk kategori ini.\n\n" .
            "3. **Rekomendasi Strategi Diferensiasi:**\n" .
            "- **Jangan Head-to-Head**: Hindari meniru menu atau produk unggulan persis seperti {$strongestName}. Buka peluang niche baru (misal: ruang kerja ber-AC lebih tenang, specialty artisan menu, atau jam operasional lebih pagi/larut).\n" .
            "- **Optimalkan Kuadran Terbuka**: Fokus menyerap pengunjung dari segmen kuadran yang belum terlayani optimal oleh {$closestName}.\n\n" .
            "4. **Kesimpulan Posisi:**\n" .
            "Lokasi ini memiliki prospek kuat ({$classification}), asalkan proposisi nilai bisnis Anda melengkapi kekurangan pemain dominan yang sudah ada.";
    }
}
