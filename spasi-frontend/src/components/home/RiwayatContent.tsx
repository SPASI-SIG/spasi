"use client";

import { Download } from "lucide-react";
import { formatScore } from "@/lib/feasibility";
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
  { id: "h-1", title: "Kafe Kopi Susu — Jl. Pajajaran", date: "3 Okt 2026", sector: "Kuliner (FnB)", score: 84.5 },
  { id: "h-2", title: "Minimarket — Sukasari", date: "2 Okt 2026", sector: "Ritel", score: 63.2 },
  { id: "h-3", title: "Laundry Kiloan — Tegallega", date: "28 Sep 2026", sector: "Jasa", score: 41.8 },
];

export function RiwayatContent({ onClose }: RiwayatContentProps) {
  return (
    <div className="flex flex-col relative min-h-full">
      <PanelHero
        eyebrow={`Arsip · ${HISTORY.length} evaluasi`}
        title="Riwayat Analisis"
        onClose={onClose}
        className="h-[190px] shrink-0"
      />

      <div className="relative -mt-7 z-10 w-full rounded-t-[32px] bg-white shadow-floating border-t border-slate-100 flex flex-col gap-8 px-7 pt-8 pb-14 panel-stagger">
        <h3 className="font-display text-[18px] font-bold text-slate-900 leading-tight">
          Daftar Evaluasi
        </h3>

        <ol className="flex flex-col gap-6">
          {HISTORY.map((entry) => (
            <li key={entry.id} className="group flex items-start justify-between gap-4 pb-5 border-b border-slate-100 last:border-b-0 last:pb-0">
              <div className="flex min-w-0 flex-col">
                <span className="text-[13px] font-medium text-slate-400 tabular-nums">
                  {entry.date}
                </span>
                <span className="mt-1.5 font-display text-[16px] font-bold tracking-wide text-slate-900 leading-snug break-words">
                  {entry.title}
                </span>
                <span className="mt-1 text-[13px] text-slate-500">{entry.sector}</span>
              </div>

              <div className="flex shrink-0 flex-col items-end gap-2.5">
                <span className="font-display text-[22px] font-bold leading-none text-slate-900 tabular-nums">
                  {formatScore(entry.score)}
                </span>
                <button
                  type="button"
                  title="Unduh ringkasan analisis"
                  aria-label={`Unduh ringkasan analisis ${entry.title}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-blue-600 active:scale-[0.97] transition-[color,background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
