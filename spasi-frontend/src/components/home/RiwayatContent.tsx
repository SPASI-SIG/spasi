"use client";

import * as React from "react";
import { ArrowUpRight, Check, Download } from "lucide-react";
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

function toFilenameSlug(title: string, fallbackId: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return slug || fallbackId;
}

export function RiwayatContent({ items, selectedId, onInspect, onClose }: RiwayatContentProps) {
  const [downloadedId, setDownloadedId] = React.useState<string | null>(null);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleDownload = (entry: RecentAnalysis) => {
    if (typeof window === "undefined") return;

    const payload = {
      exported_at: new Date().toISOString(),
      platform: "SPASI",
      analysis: entry,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `spasi-${toFilenameSlug(entry.title, entry.analysis_id)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    setDownloadedId(entry.analysis_id);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setDownloadedId(null), 1500);
  };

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
              const isDownloaded = downloadedId === entry.analysis_id;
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
                      onClick={() => handleDownload(entry)}
                      title={isDownloaded ? "Laporan diunduh" : "Unduh ringkasan analisis"}
                      aria-label={`Unduh ringkasan analisis ${entry.title}`}
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-full active:scale-[0.97] transition-[color,background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                        isDownloaded
                          ? "bg-tier-success-bg text-tier-success-text"
                          : "text-slate-500 hover:bg-accent-soft hover:text-accent"
                      )}
                    >
                      {isDownloaded ? (
                        <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <Download className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      )}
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
