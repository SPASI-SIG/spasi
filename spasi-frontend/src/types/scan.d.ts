import type { BusinessType, FeasibilityClassification, LatLngTuple } from './spatial';

export interface QuadrantBounds {
  low: { latitude: number; longitude: number };
  high: { latitude: number; longitude: number };
}

export interface QuadrantCenter {
  latitude: number;
  longitude: number;
}

export interface QuadrantDetail {
  code: 'NE' | 'NW' | 'SW' | 'SE';
  name: string;
  center: QuadrantCenter;
  bounds: QuadrantBounds;
  raw_count: number;
}

export interface ScannedPoi {
  place_id: string;
  name: string;
  primary_type: string;
  latitude: number;
  longitude: number;
  rating: number | null;
  user_rating_count: number;
  price_level: string | null;
  formatted_address: string;
  quadrant: 'NE' | 'NW' | 'SW' | 'SE';
  distance_meters: number | null;
}

export interface AnchorItem {
  id: number;
  name: string;
  category: 'education' | 'mall' | 'transit';
  sub_type: string;
  latitude: number;
  longitude: number;
  distance_meters: number;
  within_radius: boolean;
  metadata?: Record<string, unknown>;
}

export interface AnchorSummary {
  total_in_radius: number;
  education_in_radius: number;
  mall_in_radius: number;
  transit_in_radius: number;
  nearest_education?: AnchorItem | null;
  nearest_mall?: AnchorItem | null;
  nearest_transit?: AnchorItem | null;
}

export interface ScoreBreakdown {
  market_score: number;
  density_score: number;
  traffic_score: number;
  spatial_score: number;
  education_score: number;
  mall_score: number;
  transit_score: number;
  weights: {
    market: number;
    education: number;
    transit: number;
    mall: number;
  };
  nearest_education?: string | null;
  nearest_mall?: string | null;
  nearest_transit?: string | null;
  total_reviews?: number;
  is_within_study_area?: boolean;
}

export interface SpatialScanResult {
  analysis_id?: string;
  history_id?: number;
  title?: string;
  center: { lat: number; lng: number };
  radius_meters: number;
  sector: BusinessType;
  total_raw_points: number;
  total_unique_points: number;
  total_reviews?: number;
  score: number;
  classification: FeasibilityClassification;
  average_competitor_rating: number;
  score_breakdown?: ScoreBreakdown;
  anchors?: {
    all: AnchorItem[];
    education: AnchorItem[];
    mall: AnchorItem[];
    transit: AnchorItem[];
    summary: AnchorSummary;
  };
  quadrants: {
    NE: QuadrantDetail;
    NW: QuadrantDetail;
    SW: QuadrantDetail;
    SE: QuadrantDetail;
  };
  pois: ScannedPoi[];
}

export interface ScanQuadrantsPayload {
  lat: number;
  lng: number;
  radius?: number;
  sector?: BusinessType;
  title?: string;
  save?: boolean;
}
