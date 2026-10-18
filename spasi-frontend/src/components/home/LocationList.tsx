"use client";

import * as React from "react";
import { ShoppingBag, UtensilsCrossed, Wrench } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { formatBalancedText, cn } from "@/lib/utils";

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

const SECTOR_ICONS: Record<BusinessType, React.ElementType> = {
  fnb: UtensilsCrossed,
  retail: ShoppingBag,
  services: Wrench,
};

const TIER_HALO: Record<string, string> = {
  "Sangat Layak": "ring-tier-success-subtle",
  Layak: "ring-tier-warning-subtle",
  "Kurang Layak": "ring-tier-danger-subtle",
};

export function LocationList({ items, selectedId, onSelect, subtitle }: LocationListProps) {
  const displayItems = items.slice(0, 4);

  return (
    <section aria-label="Daftar lokasi analisis" className="mx-6 flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-section-heading text-text-primary">Lokasi Terkini</h2>
        {subtitle && (
          <p className="text-caption text-text-secondary [text-wrap:balance]">
            {subtitle}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        {displayItems.map((item) => {
          const isSelected = item.analysis_id === selectedId;
          const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];
          const sectorLabel = SECTOR_LABELS[item.business_type] ?? item.business_type;
          const SectorIcon = SECTOR_ICONS[item.business_type] ?? UtensilsCrossed;
          const haloClass = TIER_HALO[item.classification] ?? "ring-tier-warning-subtle";

          return (
            <button
              key={item.analysis_id}
              type="button"
              onClick={() => onSelect(item.analysis_id)}
              aria-current={isSelected ? "true" : undefined}
              className={cn(
                "relative flex min-h-[56px] h-14 w-full items-center justify-between px-3 py-2 rounded-inner shadow-xs text-left transition-[background-color,border-color,transform] duration-ui ease-panel active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                isSelected
                  ? "border border-accent bg-accent-soft before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[3px] before:rounded-r-full before:bg-accent"
                  : "border border-border/80 bg-surface hover:bg-accent-soft/60"
              )}
            >
              {/* Left Stack: 36px Neutral Icon Tile + Name & Sector */}
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-shell/5 text-text-secondary"
                  aria-hidden="true"
                >
                  <SectorIcon className="h-4 w-4" />
                </div>

                <div className="flex flex-col min-w-0 justify-center">
                  <span
                    className={cn(
                      "text-label leading-tight truncate",
                      isSelected ? "font-semibold text-text-primary" : "font-medium text-text-primary"
                    )}
                  >
                    {formatBalancedText(item.title)}
                  </span>
                  <div className="flex items-center gap-1.5 text-caption text-text-tertiary leading-tight font-normal">
                    <span
                      className={cn("h-2 w-2 shrink-0 rounded-full ring-[3px] ring-offset-0", palette.dotClass, haloClass)}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {sectorLabel} · {item.classification}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Stack: Score Numeral over 40x4px Micro-Bar */}
              <div className="flex flex-col items-end gap-1 shrink-0 ml-3">
                <span className="text-label font-semibold tabular-nums text-text-primary leading-none">
                  {formatScore(item.score)}
                </span>
                <div className="h-1 w-10 rounded-full bg-border/60 overflow-hidden relative" aria-hidden="true">
                  <div
                    className={cn("h-full rounded-full transition-[width] duration-data ease-panel", palette.barClass, "w-[var(--pct)]")}
                    style={{ "--pct": `${item.score}%` } as React.CSSProperties}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
