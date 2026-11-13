"use client";

import { FEASIBILITY_PALETTE } from "@/lib/feasibility";
import { cn } from "@/lib/utils";

const TIERS = [
  { label: "Sangat Layak", threshold: "≥80", key: "Sangat Layak" as const },
  { label: "Layak", threshold: "50–79", key: "Layak" as const },
  { label: "Kurang Layak", threshold: "<50", key: "Kurang Layak" as const },
];

export function MapLegend() {
  return (
    <div
      aria-label="Legenda Kelayakan Peta"
      className="pointer-events-auto fixed bottom-4 right-4 z-30 flex items-center gap-3.5 rounded-full border border-slate-200/80 bg-white/90 px-4 py-1.5 text-xs font-medium text-slate-700 shadow-floating backdrop-blur-md select-none"
    >
      {TIERS.map(({ label, threshold, key }) => {
        const palette = FEASIBILITY_PALETTE[key];
        return (
          <div key={key} className="flex items-center gap-1.5">
            <span
              className={cn("h-2 w-2 shrink-0 rounded-full", palette.dotClass)}
              aria-hidden="true"
            />
            <span className="text-[11px] text-slate-700">
              {label}{" "}
              <span className="text-slate-400 font-mono tabular-nums text-[10px]">({threshold})</span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
