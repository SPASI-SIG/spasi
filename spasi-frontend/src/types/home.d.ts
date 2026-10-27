import type { User } from './auth';
import type { BusinessType, FeasibilityClassification, LatLngTuple } from './spatial';

export interface RecentAnalysis {
  analysis_id: string;
  title: string;
  address: string;
  business_type: BusinessType;
  coordinates: LatLngTuple;
  radius_meters: number;
  score: number;
  classification: FeasibilityClassification;
  image_url?: string;
  created_at: string;
}

export interface HubStats {
  total_analyses: number;
  average_score: number | null;
  sangat_layak_count: number;
  last_analysis_at: string | null;
}

export interface RecentAiSession {
  session_id: string;
  analysis_id: string;
  location_title: string;
  business_type: BusinessType;
  last_prompt: string;
  last_reply_snippet: string;
  data_references_count: number;
  updated_at: string;
}

export interface KpiInfographicData {
  classification_counts: {
    sangat_layak: number;
    layak: number;
    kurang_layak: number;
  };
  sector_distribution: Record<BusinessType, { count: number; avg_score: number }>;
  total_coverage_km2: number;
  average_radius_meters: number;
  decision_readiness_score: number;
}

export interface ServerConnectivityStatus {
  state: 'connected' | 'simulated_stc' | 'disconnected';
  latency_ms: number;
  endpoint: string;
  last_checked: string;
  message?: string;
}

export interface HubOverview {
  user: User;
  stats: HubStats;
  recent_analyses: RecentAnalysis[];
  recent_ai_sessions: RecentAiSession[];
  kpi: KpiInfographicData;
}

export interface HubOverviewResponse {
  status: 'success';
  data: HubOverview;
}

export type HubDataSource = 'api' | 'stc-mock';

export interface HubOverviewResult {
  data: HubOverview;
  source: HubDataSource;
}
