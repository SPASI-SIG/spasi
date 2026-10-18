"use client";

import type { RecentAnalysis } from "@/types/home";

export interface SpatialParamsProps {
  item: RecentAnalysis | null;
}

export function SpatialParams({ item }: SpatialParamsProps) {
  if (!item) return null;

  const areaKm2 = (Math.PI * Math.pow(item.radius_meters, 2)) / 1_000_000;

  return (
    <div aria-label="Parameter Spasial" className="mx-6 flex flex-col gap-3 py-2">
      <h2 className="text-section-heading text-text-primary">Parameter Spasial</h2>
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-2">
          <div className="flex min-h-[44px] flex-col justify-center rounded-inner bg-surface border border-border/80 px-3 py-2 shadow-xs">
            <span className="text-[13px] text-text-tertiary">Radius Buffer</span>
            <span className="text-body-semibold font-semibold text-text-primary tabular-nums">
              {item.radius_meters.toLocaleString("id-ID")} m
            </span>
          </div>
          <div className="flex min-h-[44px] flex-col justify-center rounded-inner bg-surface border border-border/80 px-3 py-2 shadow-xs">
            <span className="text-[13px] text-text-tertiary">Luas Area</span>
            <span className="text-body-semibold font-semibold text-text-primary tabular-nums">
              {areaKm2.toFixed(2)} km²
            </span>
          </div>
        </div>
        <div className="flex min-h-[44px] flex-col justify-center rounded-inner bg-surface border border-border/80 px-3 py-2 shadow-xs">
          <span className="text-[13px] text-text-tertiary">Koordinat</span>
          <span className="text-body-semibold font-semibold text-text-primary tabular-nums">
            {item.coordinates[0].toFixed(4)}, {item.coordinates[1].toFixed(4)}
          </span>
        </div>
      </div>
    </div>
  );
}
