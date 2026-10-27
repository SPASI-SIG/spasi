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
        // 1. Validasi Input dari Frontend
        $request->validate([
            'analysis_data' => 'required|array', // Harus berupa objek/array hasil SPK
            'question' => 'required|string'      // Pertanyaan konsultasi dari user
        ]);

        // 2. Ubah array analisis menjadi string JSON agar bisa dibaca AI
        $contextData = json_encode($request->analysis_data, JSON_PRETTY_PRINT);
        
        // 3. Susun System Prompt (Instruksi Utama AI)
        $systemPrompt = "Anda adalah AI konsultan bisnis spasial ahli untuk aplikasi SPASI (Sistem Pendukung Analisis Spasial Investasi). " .
                        "Berdasarkan data analisis kelayakan lokasi berikut:\n" . 
                        $contextData . 
                        "\n\nTolong jawab pertanyaan pengguna di bawah ini. Jawab dengan profesional, ringkas, dan berikan insight strategis. Jangan gunakan format Markdown berlebihan jika tidak perlu.\n\n" .
                        "Pertanyaan Pengguna: " . $request->question;

        // 4. Siapkan Payload untuk Gemini API (Model: gemini-1.5-flash)
        $payload = [
            'contents' => [
                [
                    'role' => 'user',
                    'parts' => [
                        ['text' => $systemPrompt]
                    ]
                ]
            ]
        ];

        // 5. Tembak Google Gemini API
        $apiKey = env('GEMINI_API_KEY');
        
        try {
            $response = Http::withHeaders([
                'Content-Type' => 'application/json',
            ])->post("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key={$apiKey}", $payload);

            if ($response->successful()) {
                $result = $response->json();
                
                // Ekstrak teks balasan dari struktur JSON Gemini yang cukup dalam
                $aiText = $result['candidates'][0]['content']['parts'][0]['text'] ?? 'Maaf, AI tidak dapat merespons saat ini.';
                
                return response()->json([
                    'message' => 'Insight berhasil di-generate',
                    'data' => [
                        'answer' => $aiText
                    ]
                ]);
            }

            // Jika API Google menolak/error
            return response()->json([
                'message' => 'Gagal terhubung ke Gemini API',
                'error' => $response->json()
            ], $response->status());

        } catch (\Exception $e) {
            // Tangkap error server/jaringan dan simpan di log Laravel
            Log::error('Gemini API Error: ' . $e->getMessage());
            return response()->json([
                'message' => 'Terjadi kesalahan sistem saat menghubungi AI.',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}