import { apiClient } from '@/lib/api-client';
import type { RecentAnalysis } from '@/types/home';
import type { ScanQuadrantsPayload, SpatialScanResult } from '@/types/scan';

export interface ScanApiResponse {
  status: 'success' | 'error';
  message: string;
  data: SpatialScanResult;
}

export interface HistoryListApiResponse {
  message: string;
  data: RecentAnalysis[];
}

export interface HistoryDetailApiResponse {
  message: string;
  data: {
    analysis_id: string;
    id: number;
    title: string;
    address: string;
    business_type: string;
    coordinates: [number, number];
    radius_meters: number;
    score: number;
    classification: string;
    image_url: string;
    raw_response?: SpatialScanResult;
    created_at: string;
  };
}

export const scanService = {
  async scanQuadrants(payload: ScanQuadrantsPayload): Promise<SpatialScanResult> {
    const res = await apiClient<ScanApiResponse>('/analysis/scan-quadrants', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.data;
  },

  async getHistory(): Promise<RecentAnalysis[]> {
    const res = await apiClient<HistoryListApiResponse>('/analysis/history');
    return res.data ?? [];
  },

  async getAnalysisDetail(analysisId: string): Promise<SpatialScanResult | null> {
    try {
      const res = await apiClient<HistoryDetailApiResponse>(`/analysis/history/${analysisId}`);
      if (res.data?.raw_response && res.data.raw_response.pois) {
        return res.data.raw_response;
      }
      return null;
    } catch {
      return null;
    }
  },
};
