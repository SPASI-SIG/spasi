"use client";

import { Download } from "lucide-react";
import { classifyScore, FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { cn } from "@/lib/utils";
import { PanelHero } from "./PanelHero";

export interface RiwayatContentProps {
  onClose: () => void;
}

interface HistoryEntry {
  id: string;
  title: string;
  date: string;
  sector: string;
  score: number;
}

const HISTORY: HistoryEntry[] = [
  { id: "h-1", title: "Kafe Kopi Susu — Jl. Pajajaran", date: "3 Okt 2026", sector: "Kuliner (F&B)", score: 84.5 },
  { id: "h-2", title: "Minimarket — Sukasari", date: "2 Okt 2026", sector: "Ritel", score: 63.2 },
  { id: "h-3", title: "Laundry Kiloan — Tegallega", date: "28 Sep 2026", sector: "Jasa", score: 41.8 },
];

export function RiwayatContent({ onClose }: RiwayatContentProps) {
  return (
    <div className="flex flex-col relative min-h-full">
      <PanelHero
        title="Riwayat Analisis"
        meta={`${HISTORY.length} evaluasi tersimpan`}
        onClose={onClose}
      />

      <div className="relative -mt-6 z-10 w-full rounded-t-[28px] bg-white shadow-floating flex flex-col px-[28px] pt-[28px] pb-[48px] panel-stagger">
        <ol className="flex flex-col divide-y divide-slate-100">
          {HISTORY.map((entry) => {
            const tier = classifyScore(entry.score);
            const palette = FEASIBILITY_PALETTE[tier];
            return (
              <li
                key={entry.id}
                className="group flex items-start justify-between gap-4 py-5 first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 flex-col">
                  <span className="font-display text-[15.5px] font-semibold text-slate-900 leading-snug break-words">
                    {entry.title}
                  </span>
                  <span className="mt-1 text-[13px] text-slate-500 tabular-nums">
                    {entry.sector} · {entry.date}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-3 pt-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn("h-2 w-2 rounded-full shrink-0", palette.dotClass)}
                      aria-hidden="true"
                    />
                    <span className="font-display text-[20px] font-bold leading-none text-slate-900 tabular-nums">
                      {formatScore(entry.score)}
                    </span>
                  </div>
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
      </div>
    </div>
  );
}
