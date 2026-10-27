"use client";

import dynamic from "next/dynamic";
import type { RecentAnalysis } from "@/types/home";
import type L from "leaflet";

const DynamicFullMap = dynamic(() => import("./FullMapCanvas"), {
  ssr: false,
  loading: () => (
    <div
      className="fixed inset-0 flex h-[100dvh] w-[100vw] flex-col items-center justify-center bg-slate-100 z-0"
      aria-label="Memuat Kanvas Spasial"
      role="status"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
      <p className="mt-3 font-sans text-xs text-slate-500">Memuat Kanvas Spasial...</p>
    </div>
  ),
});

export interface FullMapWrapperProps {
  items: RecentAnalysis[] | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMapReady?: (map: L.Map) => void;
  userLocation?: [number, number] | null;
}

export function FullMapWrapper({
  items,
  selectedId,
  onSelect,
  onMapReady,
  userLocation,
}: FullMapWrapperProps) {
  if (items === null) {
    return (
      <div
        className="fixed inset-0 flex h-[100dvh] w-[100vw] flex-col items-center justify-center bg-slate-100 z-0"
        aria-label="Memuat Data Geospasial"
        role="status"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
        <p className="mt-3 font-sans text-xs text-slate-500">Memuat Data Spasial...</p>
      </div>
    );
  }

  return (
    <DynamicFullMap
      items={items}
      selectedId={selectedId}
      onSelect={onSelect}
      onMapReady={onMapReady}
      userLocation={userLocation}
    />
  );
}
