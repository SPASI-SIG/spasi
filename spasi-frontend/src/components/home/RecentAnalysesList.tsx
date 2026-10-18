"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { FEASIBILITY_PALETTE } from "@/lib/feasibility";
import { analysisHref } from "@/lib/sectors";
import type { RecentAnalysis } from "@/types/home";

interface RecentAnalysesListProps {
  items: RecentAnalysis[] | null;
  selectedId: string | null;
  onSelect: (id: string) => void;
  /** Opsional untuk backwards-compatibility */
  onDelete?: (analysisId: string) => Promise<void>;
}

export function RecentAnalysesList({
  items,
  selectedId,
  onSelect,
}: RecentAnalysesListProps) {
  const activeId = selectedId ?? items?.[0]?.analysis_id ?? null;

  if (items === null) {
    return (
      <div
        aria-busy="true"
        aria-label="Memuat daftar lokasi analisis"
        className="pointer-events-auto flex h-14 w-full items-center gap-2 rounded-2xl border border-border bg-surface p-2 shadow-sm animate-pulse"
      >
        <div className="h-10 w-28 rounded-xl bg-canvas" />
        <div className="h-10 w-32 rounded-xl bg-canvas" />
        <div className="ml-auto h-10 w-28 rounded-xl bg-canvas" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="pointer-events-auto flex h-14 w-full items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-2 shadow-sm">
        <span className="px-3 text-sm font-medium text-text-tertiary">
          Belum ada lokasi yang dianalisis
        </span>
        <Link
          href={analysisHref()}
          className="flex min-h-[40px] items-center gap-1.5 rounded-xl bg-accent hover:bg-accent-hover px-4 text-sm font-semibold text-white shadow-xs transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Analisis baru</span>
        </Link>
      </div>
    );
  }

  // Menampilkan hingga 5 riwayat analisis terkini
  const displayItems = items.slice(0, 5);

  return (
    <div
      id="riwayat"
      aria-label="Daftar Lokasi Analisis Terkini"
      className="pointer-events-auto flex w-full items-center gap-2.5 rounded-2xl border border-border bg-surface p-2 shadow-sm"
    >
      {/* Scrollable Chips List with Edge Fade */}
      <div
        className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto px-1"
        style={{
          maskImage: "linear-gradient(to right, transparent, black 16px, black calc(100% - 16px), transparent)",
          WebkitMaskImage: "linear-gradient(to right, transparent, black 16px, black calc(100% - 16px), transparent)",
        }}
      >
        {displayItems.map((item) => {
          const isSelected = item.analysis_id === activeId;
          const shortTitle = item.title.split("—")[0].trim();
          const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];

          return (
            <button
              key={item.analysis_id}
              type="button"
              data-active={isSelected ? "true" : undefined}
              aria-current={isSelected ? "true" : undefined}
              onClick={() => onSelect(item.analysis_id)}
              className={`flex shrink-0 min-h-[40px] items-center gap-2 rounded-xl px-3.5 py-2 text-left whitespace-nowrap transition-[transform,background-color,border-color,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 ${
                isSelected
                  ? "border border-accent bg-accent-soft text-text-primary font-semibold shadow-xs"
                  : "border border-border bg-surface text-text-secondary hover:bg-canvas font-medium"
              }`}
              title={item.title}
              aria-label={`${item.title}, skor ${item.score.toFixed(1)}`}
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: palette.dot }}
              />
              <span className="text-sm whitespace-nowrap">
                {shortTitle}
              </span>
              <span className="text-[13px] text-text-tertiary tabular-nums font-semibold">
                · {item.score.toFixed(1)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Single Primary CTA with single Plus icon */}
      <Link
        href={analysisHref()}
        className="flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl bg-accent hover:bg-accent-hover px-4 text-sm font-semibold text-white shadow-xs transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        title="Mulai Analisis Lokasi Baru"
      >
        <Plus className="h-4 w-4 stroke-[2.5]" />
        <span className="whitespace-nowrap">Analisis baru</span>
      </Link>
    </div>
  );
}
