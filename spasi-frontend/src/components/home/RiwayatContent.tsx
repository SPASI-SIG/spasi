"use client";

import { ArrowUpRight, Download } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { cn } from "@/lib/utils";
import { PanelHero } from "./PanelHero";

export interface RiwayatContentProps {
  items: RecentAnalysis[];
  selectedId?: string | null;
  onInspect: (id: string) => void;
  onClose: () => void;
}

const SECTOR_LABELS: Record<BusinessType, string> = {
  fnb: "Kuliner (F&B)",
  retail: "Ritel",
  services: "Jasa",
};

export function RiwayatContent({ items, selectedId, onInspect, onClose }: RiwayatContentProps) {
  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <PanelHero
        title="Riwayat Analisis"
        meta={`${items.length} evaluasi tersimpan`}
        onClose={onClose}
      />

      <div
        tabIndex={0}
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none rounded-t-[28px] bg-white px-[32px] py-[16px] sm:px-[48px] sm:py-[24px] flex flex-col focus-visible:outline-none"
      >
        {items.length === 0 ? (
          <p className="py-8 text-type-secondary text-slate-500">
            Belum ada riwayat evaluasi spasial yang tersimpan.
          </p>
        ) : (
          <ol className="flex flex-col divide-y divide-slate-100">
            {items.map((entry) => {
              const palette =
                FEASIBILITY_PALETTE[entry.classification] ?? FEASIBILITY_PALETTE["Layak"];
              const isSelected = entry.analysis_id === selectedId;
              const formattedDate = new Date(entry.created_at).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              });

              return (
                <li
                  key={entry.analysis_id}
                  className="group flex items-start justify-between gap-4 py-5 first:pt-1 last:pb-1"
                >
                  <button
                    type="button"
                    onClick={() => onInspect(entry.analysis_id)}
                    className="flex min-w-0 flex-1 flex-col text-left rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <span
                      className={cn(
                        "font-display text-type-body font-semibold break-words transition-colors",
                        isSelected
                          ? "text-accent"
                          : "text-slate-900 group-hover:text-accent"
                      )}
                    >
                      {entry.title}
                    </span>
                    <span className="mt-1 text-type-secondary text-slate-500 tabular-nums">
                      {SECTOR_LABELS[entry.business_type] ?? entry.business_type} · {formattedDate}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-2 pt-0.5">
                    <div className="flex items-center gap-2 pr-1">
                      <span
                        className={cn("h-2 w-2 rounded-full shrink-0", palette.dotClass)}
                        aria-hidden="true"
                      />
                      <span className="font-display text-type-body font-bold text-slate-900 tabular-nums">
                        {formatScore(entry.score).replace(".", ",")}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onInspect(entry.analysis_id)}
                      title="Lihat ringkasan analisis"
                      aria-label={`Lihat ringkasan analisis ${entry.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-accent-soft hover:text-accent active:scale-[0.97] transition-[color,background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <ArrowUpRight className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      title="Unduh ringkasan analisis"
                      aria-label={`Unduh ringkasan analisis ${entry.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-accent-soft hover:text-accent active:scale-[0.97] transition-[color,background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
