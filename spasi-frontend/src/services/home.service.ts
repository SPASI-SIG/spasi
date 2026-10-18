import { apiClient, ApiError } from '@/lib/api-client';
import type { User } from '@/types/auth';
import type {
  DeleteAnalysisResponse,
  HubOverview,
  HubOverviewResponse,
  HubOverviewResult,
  HubStats,
  KpiInfographicData,
  RecentAiSession,
  RecentAnalysis,
} from '@/types/home';

/**
 * STC (Subject To Contract) — Home Hub service.
 * Endpoint backend belum tersedia. Pada mode development, kegagalan berikut
 * dialihkan ke data simulasi lokal agar `/home` tetap bisa diakses manual:
 *  - 0   : backend tidak berjalan / tidak terjangkau
 *  - 401 : auth backend belum selesai / belum ada token
 *  - 404 : route belum dibuat di Laravel
 *  - 405 : method belum didaftarkan
 * Di production, error diteruskan apa adanya ke UI.
 */
const IS_DEV = process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_USE_STC_MOCK === 'true';
const STC_FALLBACK_STATUSES = new Set([0, 401, 404, 405]);

function shouldUseStcMock(err: unknown): boolean {
  return IS_DEV && err instanceof ApiError && STC_FALLBACK_STATUSES.has(err.status);
}

const MOCK_USER: User = {
  id: 'dev-1',
  name: 'Pengembang SPASI',
  email: 'dev@spasi.local',
  created_at: '2026-09-28T08:00:00.000Z',
};

/** Simulasi lokal; dimutasi oleh `deleteRecentAnalysis` agar alur hapus bisa diuji. */
let mockAnalyses: RecentAnalysis[] = [
  {
    analysis_id: 'anls-stc-0005',
    title: 'Kafe Kopi Susu — Jl. Pajajaran',
    address: 'Jl. Raya Pajajaran No. 18, Baranangsiang, Bogor Timur',
    business_type: 'fnb',
    coordinates: [-6.6024, 106.8077],
    radius_meters: 1000,
    score: 84.5,
    classification: 'Sangat Layak',
    image_url: '/images/mock/cafe-pajajaran.jpg',
    created_at: '2026-10-03T09:12:00.000Z',
  },
  {
    analysis_id: 'anls-stc-0004',
    title: 'Minimarket — Sukasari',
    address: 'Jl. Siliwangi No. 72, Sukasari, Bogor Timur',
    business_type: 'retail',
    coordinates: [-6.6152, 106.8021],
    radius_meters: 750,
    score: 63.2,
    classification: 'Layak',
    image_url: '/images/mock/minimarket-sukasari.jpg',
    created_at: '2026-10-02T14:40:00.000Z',
  },
  {
    analysis_id: 'anls-stc-0003',
    title: 'Laundry Kiloan — Tegallega',
    address: 'Jl. Pandu Raya No. 5, Tegal Gundil, Bogor Utara',
    business_type: 'services',
    coordinates: [-6.5792, 106.8113],
    radius_meters: 500,
    score: 41.8,
    classification: 'Kurang Layak',
    image_url: '/images/mock/laundry-tegallega.jpg',
    created_at: '2026-10-01T10:05:00.000Z',
  },
  {
    analysis_id: 'anls-stc-0002',
    title: 'Rumah Makan Sunda — Dramaga',
    address: 'Jl. Raya Dramaga Km. 7, Dramaga, Kab. Bogor',
    business_type: 'fnb',
    coordinates: [-6.5561, 106.7311],
    radius_meters: 1000,
    score: 81.0,
    classification: 'Sangat Layak',
    image_url: '/images/mock/resto-dramaga.jpg',
    created_at: '2026-09-30T16:22:00.000Z',
  },
];

const MOCK_AI_SESSIONS: RecentAiSession[] = [
  {
    session_id: 'ai-sess-001',
    analysis_id: 'anls-stc-0005',
    location_title: 'Kafe Kopi Susu — Jl. Pajajaran',
    business_type: 'fnb',
    last_prompt: 'Apakah radius 1.000m cukup aman dari saturasi kompetitor kafe?',
    last_reply_snippet: 'Meskipun terdapat 12 kompetitor dalam radius 1.000m, potensi pejalan kaki berada pada kategori Tinggi (82%) di sekitar simpul jalan utama yang menopang permintaan.',
    data_references_count: 3,
    updated_at: '2026-10-03T11:20:00.000Z',
  },
  {
    session_id: 'ai-sess-002',
    analysis_id: 'anls-stc-0004',
    location_title: 'Minimarket — Sukasari',
    business_type: 'retail',
    last_prompt: 'Fasilitas umum apa yang paling menunjang skor kelayakan 63.2% ini?',
    last_reply_snippet: 'Fasilitas penunjang primer berada pada jarak 180m (pusat pemukiman dan SPBU), memberikan arus kunjungan harian yang konsisten bagi toko ritel.',
    data_references_count: 2,
    updated_at: '2026-10-02T15:10:00.000Z',
  },
  {
    session_id: 'ai-sess-003',
    analysis_id: 'anls-stc-0003',
    location_title: 'Laundry Kiloan — Tegallega',
    business_type: 'services',
    last_prompt: 'Mengapa klasifikasi lokasi ini tergolong Kurang Layak?',
    last_reply_snippet: 'Skor 41.8% dipicu oleh akses pejalan kaki yang rendah dan jarak fasilitas umum penunjang melebihi 600m dari titik pin yang dipilih.',
    data_references_count: 2,
    updated_at: '2026-10-01T10:30:00.000Z',
  },
];

function buildMockStats(items: RecentAnalysis[]): HubStats {
  if (items.length === 0) {
    return { total_analyses: 0, average_score: null, sangat_layak_count: 0, last_analysis_at: null };
  }
  const total = items.reduce((sum, item) => sum + item.score, 0);
  return {
    total_analyses: items.length,
    average_score: Math.round((total / items.length) * 10) / 10,
    sangat_layak_count: items.filter((item) => item.classification === 'Sangat Layak').length,
    last_analysis_at: items[0].created_at,
  };
}

function buildMockKpi(items: RecentAnalysis[]): KpiInfographicData {
  const counts = { sangat_layak: 0, layak: 0, kurang_layak: 0 };
  const sectorMap: Record<string, { totalScore: number; count: number }> = {
    fnb: { totalScore: 0, count: 0 },
    retail: { totalScore: 0, count: 0 },
    services: { totalScore: 0, count: 0 },
  };

  let totalArea = 0;
  let totalRadius = 0;

  for (const item of items) {
    if (item.classification === 'Sangat Layak') counts.sangat_layak += 1;
    else if (item.classification === 'Layak') counts.layak += 1;
    else if (item.classification === 'Kurang Layak') counts.kurang_layak += 1;

    if (sectorMap[item.business_type]) {
      sectorMap[item.business_type].totalScore += item.score;
      sectorMap[item.business_type].count += 1;
    }

    // Luas lingkaran buffer dalam km^2 (pi * r^2 / 1.000.000)
    const areaKm2 = (Math.PI * Math.pow(item.radius_meters, 2)) / 1_000_000;
    totalArea += areaKm2;
    totalRadius += item.radius_meters;
  }

  const sectorDistribution = {
    fnb: {
      count: sectorMap.fnb.count,
      avg_score: sectorMap.fnb.count > 0 ? Math.round(sectorMap.fnb.totalScore / sectorMap.fnb.count * 10) / 10 : 0,
    },
    retail: {
      count: sectorMap.retail.count,
      avg_score: sectorMap.retail.count > 0 ? Math.round(sectorMap.retail.totalScore / sectorMap.retail.count * 10) / 10 : 0,
    },
    services: {
      count: sectorMap.services.count,
      avg_score: sectorMap.services.count > 0 ? Math.round(sectorMap.services.totalScore / sectorMap.services.count * 10) / 10 : 0,
    },
  };

  const decisionReady = items.length > 0
    ? Math.round(((counts.sangat_layak + counts.layak) / items.length) * 100)
    : 0;

  return {
    classification_counts: counts,
    sector_distribution: sectorDistribution,
    total_coverage_km2: Math.round(totalArea * 10) / 10,
    average_radius_meters: items.length > 0 ? Math.round(totalRadius / items.length) : 0,
    decision_readiness_score: decisionReady,
  };
}

function buildMockOverview(): HubOverview {
  return {
    user: MOCK_USER,
    stats: buildMockStats(mockAnalyses),
    recent_analyses: mockAnalyses.slice(0, 5),
    recent_ai_sessions: MOCK_AI_SESSIONS,
    kpi: buildMockKpi(mockAnalyses),
  };
}

export const homeService = {
  /** STC: `GET /api/v1/home/overview` */
  async getOverview(): Promise<HubOverviewResult> {
    try {
      const response = await apiClient<HubOverviewResponse>('/home/overview');
      return { data: response.data, source: 'api' };
    } catch (err) {
      if (shouldUseStcMock(err)) {
        return { data: buildMockOverview(), source: 'stc-mock' };
      }
      throw err;
    }
  },

  /** STC: `DELETE /api/v1/spatial/analyses/{analysis_id}` */
  async deleteRecentAnalysis(analysisId: string): Promise<DeleteAnalysisResponse> {
    try {
      return await apiClient<DeleteAnalysisResponse>(
        `/spatial/analyses/${encodeURIComponent(analysisId)}`,
        { method: 'DELETE' }
      );
    } catch (err) {
      if (shouldUseStcMock(err)) {
        mockAnalyses = mockAnalyses.filter((item) => item.analysis_id !== analysisId);
        return { status: 'success', message: 'Analisis dihapus (Simulasi STC).' };
      }
      throw err;
    }
  },
};
