"use client";

import { MapPin } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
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
      <h3 className="font-display text-[18px] font-bold text-slate-900 leading-tight">
        Lokasi Terkini
      </h3>
      {subtitle && (
        <p className="mt-1.5 text-[13px] text-slate-500 leading-relaxed [text-wrap:balance]">{subtitle}</p>
      )}

      <ol className="mt-5 flex flex-col gap-2">
        {displayItems.map((item, index) => {
          const isSelected = item.analysis_id === selectedId;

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
                  "group -mx-4 flex w-[calc(100%+32px)] items-center justify-between gap-4 rounded-2xl px-4 py-3 text-left",
                  "transition-[background-color,transform] duration-150 ease-out active:scale-[0.98]",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600",
                  isSelected ? "bg-slate-50" : "hover:bg-slate-50/70"
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={cn(
                      "w-6 font-display text-[15px] sm:text-[16px] font-bold tabular-nums transition-colors duration-200",
                      isSelected ? "text-blue-600" : "text-slate-300 group-hover:text-slate-400"
                    )}
                    aria-hidden="true"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={cn(
                      "text-[15px] sm:text-[16px] leading-snug truncate",
                      isSelected ? "font-semibold text-slate-900" : "font-medium text-slate-800"
                    )}
                  >
                    {businessName}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-1.5 shrink-0 text-right">
                  <span className="text-[14px] text-slate-500">
                    {locationName}
                  </span>
                  <MapPin
                    className={cn(
                      "h-4 w-4 shrink-0 transition-colors duration-150",
                      isSelected ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"
                    )}
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
