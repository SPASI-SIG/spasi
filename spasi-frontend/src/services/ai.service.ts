import { apiClient, ApiError } from '@/lib/api-client';

export interface AiInsightRequest {
  analysis_data: Record<string, unknown>;
  question?: string;
}

export interface AiInsightResponse {
  message: string;
  insight: string;
  data?: {
    answer: string;
  };
}

const IS_DEV = process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_USE_STC_MOCK === 'true';

function generateSimulatedInsight(
  analysisData: Record<string, unknown>,
  question?: string
): string {
  const title = (analysisData.title as string) || (analysisData.name as string) || 'Lokasi Terpilih';
  const businessType = (analysisData.business_type as string) || 'fnb';
  const radius = Number(analysisData.radius_meters || 1000);
  const score = Number(analysisData.score ?? 75);
  const classification = (analysisData.classification as string) || (score >= 75 ? 'Sangat Layak' : score >= 50 ? 'Layak' : 'Kurang Layak');

  const sectorLabels: Record<string, string> = {
    fnb: 'Food & Beverage (Kuliner / Kafe)',
    retail: 'Ritel & Minimarket',
    services: 'Jasa & Komersial',
  };
  const sectorName = sectorLabels[businessType] || businessType.toUpperCase();

  const isHigh = score >= 70;
  const isModerate = score >= 50 && score < 70;

  const defaultQuestion = 'Bagaimana rekomendasi kelayakan spasial lokasi ini?';
  const userPrompt = question && question.trim().length > 0 ? question : defaultQuestion;

  const lowerQ = userPrompt.toLowerCase();

  let contextualFocus = '';
  if (lowerQ.includes('kompetitor') || lowerQ.includes('pesaing')) {
    contextualFocus = `
**Fokus Evaluasi Kompetitor:**
- Kepadatan kompetitor sejenis dalam radius ${radius}m tergolong ${isHigh ? 'moderat dengan diferensiasi jelas' : 'cukup padat dan membutuhkan positioning unik'}.
- Direkomendasikan melakukan penetrasi dengan proposisi nilai (USP) yang berbeda dari pemain eksisting di koridor jalan ini.`;
  } else if (lowerQ.includes('peluang') || lowerQ.includes('potensi')) {
    contextualFocus = `
**Fokus Peluang Pasar:**
- Arus pejalan kaki dan mobilitas kendaraan komuter di koridor ini menunjukkan tren ${isHigh ? 'sangat positif pada jam sibuk' : 'stabil namun terkonsentrasi pada jam tertentu'}.
- Sektor ${sectorName} memiliki daya tangkap (catchment capture rate) estimasi sebesar ${isHigh ? '18-24%' : '10-15%'} dari total volume harian.`;
  } else if (lowerQ.includes('risiko') || lowerQ.includes('kendala')) {
    contextualFocus = `
**Fokus Mitigasi Risiko:**
- Keterbatasan ruang parkir dan hambatan putaran balik (U-turn) merupakan variabel sensitif di titik koordinat ini.
- Disarankan menyediakan drop-off cepat dan opsi pesanan daring (delivery pick-up hub) untuk mengimbangi keterbatasan kapasitas fisik.`;
  }

  return `### Konsultasi Strategis AI — SPASI
**Konteks Lokasi:** ${title}
**Sektor Usaha:** ${sectorName} | **Radius Evaluasi:** ${radius.toLocaleString('id-ID')} m
**Skor Kelayakan:** ${score.toFixed(1)}/100 (${classification})

**Menjawab Pertanyaan:** "${userPrompt}"

1. **Analisis Aksesibilitas & Arus Trafik:**
   Titik koordinat berada pada lintasan strategis dengan konektivitas jaringan jalan utama Kota Bogor. Kerapatan generator trafik (hunian, perkantoran, dan titik transit) dalam buffer radius ${radius}m memberikan fondasi volume pengunjung yang ${isHigh ? 'sangat solid' : isModerate ? 'cukup proporsional' : 'terbatas'}.

2. **Daya Tarik Wilayah (Catchment Area):**
   Hasil pembobotan spasial mengindikasikan tingkat kesesuaian lokasi sebesar **${score.toFixed(1)}%**. Faktor pendorong terbesar adalah kedekatan dengan simpul fasilitas penunjang dan rute angkutan umum yang mempermudah jangkauan konsumen.
${contextualFocus}
3. **Rekomendasi Langkah Aksi (Actionable Steps):**
   - **Optimalisasi Jam Operasional:** Manfaatkan jam puncak (peak traffic) antara pukul 11:30–14:00 dan 17:00–20:30 WIB.
   - **Diferensiasi Produk/Layanan:** Hadirkan produk unggulan yang belum dipenuhi oleh bisnis sejenis dalam radius ${Math.round(radius / 2)}m.
   - **Kesiapan Multikanal:** Integrasikan ketersediaan kanal pemesanan digital untuk memaksimalkan tangkapan dari radius penyangga (outer buffer).

*Catatan: Rekomendasi ini dihasilkan berdasarkan model analitik spasial georeferensi SPASI & Overpass OSM.*`;
}

export const aiService = {
  /**
   * Menghubungi backend POST /api/v1/ai/insights untuk konsultasi spasial cerdas.
   * Mendukung pemanggilan fleksibel dengan objek AiInsightRequest atau sekuens parameter.
   */
  async getSpatialInsights(
    requestOrData: AiInsightRequest | Record<string, unknown>,
    question?: string
  ): Promise<AiInsightResponse> {
    const isPayloadObject =
      requestOrData &&
      typeof requestOrData === 'object' &&
      'analysis_data' in requestOrData;

    const analysisData = isPayloadObject
      ? (requestOrData as AiInsightRequest).analysis_data
      : (requestOrData as Record<string, unknown>);

    const resolvedQuestion = isPayloadObject
      ? (requestOrData as AiInsightRequest).question ?? question ?? 'Berikan analisis kelayakan dan insight strategis untuk lokasi ini.'
      : question ?? 'Berikan analisis kelayakan dan insight strategis untuk lokasi ini.';

    const requestPayload = {
      analysis_data: analysisData,
      question: resolvedQuestion,
    };

    try {
      const response = await apiClient.post<{
        message?: string;
        insight?: string;
        data?: {
          answer?: string;
        };
      }>('/ai/insights', requestPayload);

      const insightText =
        response.insight ||
        response.data?.answer ||
        'Tidak ada rekomendasi yang diberikan oleh sistem AI.';

      return {
        message: response.message || 'Insight berhasil di-generate',
        insight: insightText,
        data: {
          answer: insightText,
        },
      };
    } catch (err) {
      if (IS_DEV && err instanceof ApiError && (err.status === 0 || err.status === 404)) {
        const simulatedText = generateSimulatedInsight(analysisData, resolvedQuestion);
        return {
          message: 'Insight berhasil di-generate (Mode Simulasi Pengembang)',
          insight: simulatedText,
          data: {
            answer: simulatedText,
          },
        };
      }
      throw err;
    }
  },
};
