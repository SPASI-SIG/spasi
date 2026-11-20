"use client";

import type { RecentAnalysis } from "@/types/home";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { cn } from "@/lib/utils";

export interface LocationListProps {
  items: RecentAnalysis[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  subtitle?: string;
}

export function LocationList({ items, selectedId, onSelect, subtitle }: LocationListProps) {
  const displayItems = items.slice(0, 4);

  return (
    <section aria-label="Daftar lokasi analisis" className="w-full flex flex-col">
      <h3 className="font-display text-[17px] font-bold tracking-tight text-slate-900 leading-tight">
        Lokasi Terkini
      </h3>
      {subtitle && (
        <p className="mt-1 text-[12.5px] text-slate-600 leading-relaxed [text-wrap:balance]">
          {subtitle}
        </p>
      )}

      <ol className="mt-4 flex flex-col gap-1.5">
        {displayItems.map((item, index) => {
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
                  "group -mx-3 flex w-[calc(100%+24px)] items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left",
                  "transition-[background-color,box-shadow,transform] duration-150 ease-out active:scale-[0.97]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                  isSelected
                    ? "bg-accent-soft/80 ring-1 ring-inset ring-accent-border"
                    : "hover:bg-slate-100/80"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={cn(
                      "w-6 font-display text-[14px] font-bold tabular-nums transition-colors duration-150 shrink-0",
                      isSelected ? "text-accent" : "text-slate-500 group-hover:text-slate-700"
                    )}
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="flex flex-col min-w-0">
                    <span
                      className={cn(
                        "text-[14px] leading-snug truncate",
                        isSelected ? "font-semibold text-slate-900" : "font-medium text-slate-900"
                      )}
                    >
                      {businessName}
                    </span>
                    <span className="text-[12px] text-slate-600 truncate">
                      {locationName}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 shrink-0">
                  <span
                    className={cn("h-2 w-2 rounded-full shrink-0", palette.dotClass)}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-[13px] font-semibold text-slate-900 tabular-nums">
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
