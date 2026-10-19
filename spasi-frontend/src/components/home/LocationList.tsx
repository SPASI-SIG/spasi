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

export function LocationList({ items, selectedId, onSelect, subtitle }: LocationListProps) {
  const displayItems = items.slice(0, 4);

  return (
    <section aria-label="Daftar lokasi analisis" className="w-full flex flex-col">
      <h2 className="text-[16px] font-semibold text-text-primary leading-tight">Lokasi Terkini</h2>
      {subtitle && (
        <p className="text-[14px] font-normal text-text-secondary leading-[1.5] [text-wrap:balance] mt-1">
          {subtitle}
        </p>
      )}

      <div className="flex flex-col gap-1 mt-4">
        {displayItems.map((item) => {
          const isSelected = item.analysis_id === selectedId;
          const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];
          const sectorLabel = SECTOR_LABELS[item.business_type] ?? item.business_type;
          const SectorIcon = SECTOR_ICONS[item.business_type] ?? UtensilsCrossed;

          return (
            <button
              key={item.analysis_id}
              type="button"
              onClick={() => onSelect(item.analysis_id)}
              aria-current={isSelected ? "true" : undefined}
              className={cn(
                "-mx-3 px-3 relative flex min-h-[60px] w-[calc(100%+24px)] items-center justify-between rounded-[12px] text-left transition-[background-color,border-color,transform] duration-150 ease-out active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                isSelected
                  ? "border-l-[3px] border-accent bg-accent-soft"
                  : "border-l-[3px] border-transparent bg-transparent hover:bg-accent-soft/40"
              )}
            >
              {/* Left Stack: 36px Icon Tile (radius 10) + Name & Meta */}
              <div className="flex items-center gap-3 min-w-0 py-1">
                <div
                  className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-[10px] bg-shell/5 text-text-secondary"
                  aria-hidden="true"
                >
                  <SectorIcon className="h-4 w-4" />
                </div>

                <div className="flex flex-col min-w-0 justify-center">
                  <span
                    className={cn(
                      "text-[16px] leading-[1.5] break-words",
                      isSelected ? "font-semibold text-text-primary" : "font-medium text-text-primary"
                    )}
                  >
                    {formatBalancedText(item.title)}
                  </span>
                  <div className="text-[14px] font-normal text-text-secondary flex items-center gap-1.5 leading-none mt-1">
                    <span>{sectorLabel}</span>
                    <span>·</span>
                    <span
                      className={cn("h-2 w-2 shrink-0 rounded-full", palette.dotClass)}
                      aria-hidden="true"
                    />
                    <span>{item.classification}</span>
                  </div>
                </div>
              </div>

              {/* Right Stack: Score Numeral 16/600 (no row micro-bar) */}
              <span className="text-[16px] font-semibold tabular-nums text-text-primary shrink-0 ml-3 leading-none">
                {formatScore(item.score)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
