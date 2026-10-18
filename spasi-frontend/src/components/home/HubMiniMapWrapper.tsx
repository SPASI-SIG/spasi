"use client";

import dynamic from "next/dynamic";
import type { RecentAnalysis } from "@/types/home";

const DynamicMiniMap = dynamic(() => import("./HubMiniMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[520px] w-full flex-col items-center justify-center rounded-2xl bg-canvas p-6 text-center">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-border border-t-accent" />
      <p className="mt-3 font-sans text-xs text-text-tertiary">Memuat Telemetri Spasial...</p>
    </div>
  ),
});

interface HubMiniMapWrapperProps {
  items: RecentAnalysis[] | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function HubMiniMapWrapper({ items, selectedId, onSelect }: HubMiniMapWrapperProps) {
  if (items === null) {
    return (
      <div className="absolute inset-0 flex h-full min-h-[520px] w-full flex-col items-center justify-center rounded-2xl bg-canvas p-6 text-center animate-pulse">
        <div className="h-6 w-6 rounded-full bg-border" />
      </div>
    );
  }

  return (
    <div className="absolute inset-0 h-full w-full rounded-2xl overflow-hidden">
      <DynamicMiniMap
        items={items}
        selectedId={selectedId}
        onSelect={onSelect}
      />
    </div>
  );
}
