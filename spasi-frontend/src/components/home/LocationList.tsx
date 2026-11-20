"use client";

import type { RecentAnalysis } from "@/types/home";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { cn } from "@/lib/utils";

export interface LocationListProps {
  items: RecentAnalysis[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function LocationList({ items, selectedId, onSelect }: LocationListProps) {
  const displayItems = items.slice(0, 4);

  return (
    <section aria-label="Daftar lokasi analisis" className="w-full flex flex-col">
      <h3 className="font-display text-[17px] font-semibold text-slate-900 leading-snug">
        Lokasi Terkini
      </h3>

      <ol className="mt-3.5 flex flex-col gap-2">
        {displayItems.map((item) => {
          const isSelected = item.analysis_id === selectedId;
          const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];

          const [namePart, locPart] = item.title.split(/\s*[-—]\s*/);
          const businessName = namePart?.trim() || item.title;
          const locationName = locPart?.trim() || item.address.split(",")[0] || item.address;

          return (
            <li key={item.analysis_id}>
              <button
                type="button"
                onClick={() => onSelect(item.analysis_id)}
                aria-current={isSelected ? "true" : undefined}
                className={cn(
                  "group flex w-full items-center justify-between gap-4 rounded-2xl px-4 py-3 text-left",
                  "transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  isSelected
                    ? "bg-accent-soft/85"
                    : "bg-slate-50/70 hover:bg-slate-100/90"
                )}
              >
                <div className="flex flex-col min-w-0 gap-0.5">
                  <span
                    className={cn(
                      "text-[15px] leading-snug truncate",
                      isSelected ? "font-semibold text-accent" : "font-semibold text-slate-900"
                    )}
                  >
                    {businessName}
                  </span>
                  <span className="text-[13px] text-slate-500 truncate">
                    {locationName}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2 shrink-0">
                  <span
                    className={cn("h-2 w-2 rounded-full shrink-0", palette.dotClass)}
                    aria-hidden="true"
                  />
                  <span className="font-sans text-[15px] font-bold text-slate-900 tabular-nums">
                    {formatScore(item.score)}
                  </span>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
