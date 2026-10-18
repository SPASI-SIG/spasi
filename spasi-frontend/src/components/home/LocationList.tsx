"use client";

import type { RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { Section } from "@/components/ui/section";
import { cn } from "@/lib/utils";

export interface LocationListProps {
  items: RecentAnalysis[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

const SECTOR_LABELS: Record<BusinessType, string> = {
  fnb: "Kuliner",
  retail: "Ritel",
  services: "Jasa",
};

export function LocationList({ items, selectedId, onSelect }: LocationListProps) {
  const displayItems = items.slice(0, 4);

  return (
    <Section aria-label="Daftar lokasi analisis" className="gap-3">
      <h2 className="text-card-title text-text-primary">Lokasi Terkini</h2>
      <div className="flex flex-col gap-2">
        {displayItems.map((item) => {
          const isSelected = item.analysis_id === selectedId;
          const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];
          const sectorLabel = SECTOR_LABELS[item.business_type] ?? item.business_type;

          return (
            <button
              key={item.analysis_id}
              type="button"
              onClick={() => onSelect(item.analysis_id)}
              aria-current={isSelected ? "true" : undefined}
              className={cn(
                "flex min-h-[56px] w-full items-center justify-between p-3 rounded-inner border transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                isSelected
                  ? "border-accent bg-accent-soft shadow-xs"
                  : "border-border bg-surface hover:bg-canvas"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={cn("h-2 w-2 shrink-0 rounded-full", palette.dotClass)}
                  aria-hidden="true"
                />
                <div className="flex flex-col min-w-0">
                  <span
                    className={cn(
                      "text-label leading-tight break-words",
                      isSelected ? "font-semibold text-text-primary" : "font-medium text-text-primary"
                    )}
                  >
                    {item.title}
                  </span>
                  <span className="text-caption text-text-tertiary leading-normal font-normal">
                    {sectorLabel}
                  </span>
                </div>
              </div>

              <span className="text-label font-semibold tabular-nums text-text-primary shrink-0 ml-3">
                {formatScore(item.score)}
              </span>
            </button>
          );
        })}
      </div>
    </Section>
  );
}
