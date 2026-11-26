"use client";

import dynamic from "next/dynamic";
import type { RecentAnalysis } from "@/types/home";
import type { SpatialScanResult } from "@/types/scan";
import type L from "leaflet";

export type BasemapId = "carto-voyager" | "osm-standard" | "carto-positron" | "esri-satellite";

export interface MapLayerVisibility {
  competitors: boolean;
  anchors: boolean;
  quadrants: boolean;
}

export const DEFAULT_LAYER_VISIBILITY: MapLayerVisibility = {
  competitors: true,
  anchors: true,
  quadrants: true,
};

const DynamicFullMap = dynamic(() => import("./FullMapCanvas"), {
  ssr: false,
  loading: () => (
    <div
      className="fixed inset-0 flex h-[100dvh] w-[100vw] flex-col items-center justify-center bg-slate-100 z-0"
      aria-label="Memuat Kanvas Spasial"
      role="status"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-accent" />
      <p className="mt-3 font-sans text-type-secondary text-slate-600">Memuat Kanvas Spasial...</p>
    </div>
  ),
});

export interface FullMapWrapperProps {
  items: RecentAnalysis[] | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onEmptyMapClick?: () => void;
  onMapReady?: (map: L.Map) => void;
  userLocation?: [number, number] | null;
  isPickingLocation?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
  pickedPoint?: [number, number] | null;
  pickedRadius?: number;
  scanResult?: SpatialScanResult | null;
  basemap?: BasemapId;
  layerVisibility?: MapLayerVisibility;
}

export function FullMapWrapper({
  items,
  selectedId,
  onSelect,
  onEmptyMapClick,
  onMapReady,
  userLocation,
  isPickingLocation,
  onPickLocation,
  pickedPoint,
  pickedRadius,
  scanResult,
  basemap,
  layerVisibility,
}: FullMapWrapperProps) {
  if (items === null) {
    return (
      <div
        className="fixed inset-0 flex h-[100dvh] w-[100vw] flex-col items-center justify-center bg-slate-100 z-0"
        aria-label="Memuat Data Geospasial"
        role="status"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-accent" />
        <p className="mt-3 font-sans text-type-secondary text-slate-600">Memuat Data Spasial...</p>
      </div>
    );
  }

  return (
    <DynamicFullMap
      items={items}
      selectedId={selectedId}
      onSelect={onSelect}
      onEmptyMapClick={onEmptyMapClick}
      onMapReady={onMapReady}
      userLocation={userLocation}
      isPickingLocation={isPickingLocation}
      onPickLocation={onPickLocation}
      pickedPoint={pickedPoint}
      pickedRadius={pickedRadius}
      scanResult={scanResult}
      basemap={basemap}
      layerVisibility={layerVisibility}
    />
  );
}
