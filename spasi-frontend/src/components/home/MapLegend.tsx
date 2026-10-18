"use client";

import { FEASIBILITY_PALETTE } from "@/lib/feasibility";
import type { FeasibilityClassification } from "@/types/spatial";
import { cn } from "@/lib/utils";

const TIERS: FeasibilityClassification[] = [
  "Sangat Layak",
  "Layak",
  "Kurang Layak",
];

export function MapLegend() {
  return (
    <div
      aria-label="Legenda Kelayakan Peta"
      className="pointer-events-auto absolute bottom-4 left-4 z-20 flex items-center gap-3 rounded-inner border border-border bg-surface px-3 py-2 shadow-sm text-caption font-medium text-text-primary"
    >
      {TIERS.map((tier) => {
        const palette = FEASIBILITY_PALETTE[tier];
        return (
          <div key={tier} className="flex items-center gap-1.5">
            <span
              className={cn("h-2 w-2 shrink-0 rounded-full", palette.dotClass)}
              aria-hidden="true"
            />
            <span className="text-caption text-text-secondary">{tier}</span>
          </div>
        );
      })}
    </div>
  );
}
