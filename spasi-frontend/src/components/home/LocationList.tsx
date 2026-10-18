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
  subtitle?: string;
}

const SECTOR_LABELS: Record<BusinessType, string> = {
  fnb: "Kuliner",
  retail: "Ritel",
  services: "Jasa",
};

export function LocationList({ items, selectedId, onSelect, subtitle }: LocationListProps) {
  const displayItems = items.slice(0, 4);

  return (
    <Section aria-label="Daftar lokasi analisis" className="gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-section-heading text-text-primary">Lokasi Terkini</h2>
        {subtitle && (
          <p className="text-caption text-text-secondary [text-wrap:balance]">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1">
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
                "flex h-[52px] w-full items-center justify-between px-3 py-1.5 rounded-inner transition-colors text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                isSelected
                  ? "border border-accent bg-accent-soft shadow-xs"
                  : "border border-transparent bg-transparent hover:bg-accent-soft/60"
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={cn("h-2 w-2 shrink-0 rounded-full", palette.dotClass)}
                  aria-hidden="true"
                />
                <div className="flex flex-col min-w-0 justify-center">
                  <span
                    className={cn(
                      "text-label leading-tight truncate",
                      isSelected ? "font-semibold text-text-primary" : "font-medium text-text-primary"
                    )}
                  >
                    {item.title}
                  </span>
                  <span className="text-caption text-text-tertiary leading-tight font-normal truncate">
                    {sectorLabel} · {item.classification}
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
