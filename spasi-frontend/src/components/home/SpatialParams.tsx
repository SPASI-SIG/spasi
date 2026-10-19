"use client";

import type { RecentAnalysis } from "@/types/home";

export interface SpatialParamsProps {
  item: RecentAnalysis | null;
}

export function SpatialParams({ item }: SpatialParamsProps) {
  if (!item) return null;

  const areaKm2 = (Math.PI * Math.pow(item.radius_meters, 2)) / 1_000_000;

  return (
    <section aria-label="Parameter Spasial" className="w-full flex flex-col gap-2 bg-transparent">
      <h2 className="text-xs font-semibold text-slate-900 tracking-tight">Parameter Spasial</h2>
      <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50/60 border border-slate-200/50 p-2.5 text-center">
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-slate-500 font-medium">Radius</span>
          <span className="text-xs font-semibold text-slate-900 tabular-nums">
            {item.radius_meters.toLocaleString("id-ID")} m
          </span>
        </div>
        <div className="flex flex-col gap-0.5 border-x border-slate-200/60">
          <span className="text-[10px] text-slate-500 font-medium">Luas</span>
          <span className="text-xs font-semibold text-slate-900 tabular-nums">
            {areaKm2.toFixed(1)} km²
          </span>
        </div>
        <div className="flex flex-col gap-0.5">
          <span className="text-[10px] text-slate-500 font-medium">Koordinat</span>
          <span
            className="text-[10px] font-mono font-medium text-slate-700 tabular-nums truncate px-0.5"
            title={`${item.coordinates[0]}, ${item.coordinates[1]}`}
          >
            {item.coordinates[0].toFixed(2)}, {item.coordinates[1].toFixed(2)}
          </span>
        </div>
      </div>
    </section>
  );
}
