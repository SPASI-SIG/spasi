/**
 * STC (Subject To Contract) — Kontrak payload Home Hub.
 * Disusun frontend sebagai usulan untuk Backend Developer (Laravel 13).
 * Ubah bersama-sama bila kontrak final backend berbeda.
 */
import type { User } from './auth';
import type { BusinessType, FeasibilityClassification, LatLngTuple } from './spatial';

/** Satu entri riwayat analisis ringkas yang ditampilkan di Home. */
export interface RecentAnalysis {
  analysis_id: string;
  title: string;
  address: string;
  business_type: BusinessType;
  coordinates: LatLngTuple;
  radius_meters: number;
  /** Skor kelayakan 0–100 dari scoring engine backend. */
  score: number;
  classification: FeasibilityClassification;
  /** URL foto representatif lokasi untuk preview kartu. */
  image_url?: string;
  /** ISO 8601 */
  created_at: string;
}

/** Ringkasan agregat akun pengguna. */
export interface HubStats {
  total_analyses: number;
  /** Rata-rata skor 0–100, `null` bila belum ada analisis. */
  average_score: number | null;
  sangat_layak_count: number;
  /** ISO 8601, `null` bila belum ada analisis. */
  last_analysis_at: string | null;
}

/** Satu sesi konsultasi AI yang terikat pada konteks analisis spasial (FR-31, FR-33). */
export interface RecentAiSession {
  session_id: string;
  analysis_id: string;
  location_title: string;
  business_type: BusinessType;
  last_prompt: string;
  last_reply_snippet: string;
  data_references_count: number;
  /** ISO 8601 */
  updated_at: string;
}

/** Data KPI dan infografik portofolio analisis spasial pengguna. */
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

/** Status konektivitas riil ke server backend. */
export interface ServerConnectivityStatus {
  state: 'connected' | 'simulated_stc' | 'disconnected';
  latency_ms: number;
  endpoint: string;
  last_checked: string;
  message?: string;
}

/**
 * STC: `GET /api/v1/home/overview`
 * Headers: `Authorization: Bearer <token>`
 * Response: `{ status: "success", data: HubOverview }`
 */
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

/**
 * STC: `DELETE /api/v1/spatial/analyses/{analysis_id}`
 * Response: `{ status: "success", message: string }`
 */
export interface DeleteAnalysisResponse {
  status: 'success';
  message: string;
}

/** Asal data yang sedang dirender UI. `stc-mock` = simulasi lokal pengembangan. */
export type HubDataSource = 'api' | 'stc-mock';

export interface HubOverviewResult {
  data: HubOverview;
  source: HubDataSource;
}
