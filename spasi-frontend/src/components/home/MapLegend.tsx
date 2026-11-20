"use client";

import * as React from "react";
import { ChevronDown, GraduationCap, ShoppingBag, TrainFront } from "lucide-react";
import { FEASIBILITY_PALETTE } from "@/lib/feasibility";
import { cn } from "@/lib/utils";

const TIERS = [
  { label: "Sangat Layak", threshold: "≥80", key: "Sangat Layak" as const },
  { label: "Layak", threshold: "50–79", key: "Layak" as const },
  { label: "Kurang Layak", threshold: "<50", key: "Kurang Layak" as const },
];

const QUADRANT_SWATCHES = [
  { code: "NE", color: "bg-[#1A49C6]" },
  { code: "NW", color: "bg-[#059669]" },
  { code: "SW", color: "bg-[#D97706]" },
  { code: "SE", color: "bg-[#7C3AED]" },
];

export function MapLegend() {
  const [isExpanded, setIsExpanded] = React.useState(true);

  return (
    <aside
      aria-label="Legenda Kelayakan dan Lapisan Peta"
      className="pointer-events-auto fixed bottom-4 right-4 z-30 w-[236px] rounded-2xl border border-slate-300/90 bg-white/95 backdrop-blur-md ring-1 ring-slate-900/10 shadow-hud select-none overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        aria-controls="map-legend-body"
        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left hover:bg-slate-50/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-700">
          Legenda Peta
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-slate-600 transition-transform duration-150",
            isExpanded && "rotate-180"
          )}
          strokeWidth={2}
          aria-hidden="true"
        />
      </button>

      {isExpanded && (
        <div
          id="map-legend-body"
          className="border-t border-slate-200/80 px-3.5 py-3 flex flex-col gap-3 text-[12px]"
        >
          <div className="flex flex-col gap-1.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-600">
              Kelayakan Lokasi
            </span>
            <ul className="flex flex-col gap-1.5">
              {TIERS.map(({ label, threshold, key }) => {
                const palette = FEASIBILITY_PALETTE[key];
                return (
                  <li key={key} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={cn(
                          "h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10",
                          palette.dotClass
                        )}
                        aria-hidden="true"
                      />
                      <span className="font-medium text-slate-800 truncate">{label}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-600 shrink-0">
                      {threshold}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="h-px bg-slate-200/80 w-full" aria-hidden="true" />

          <div className="flex flex-col gap-1.5">
            <span className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-600">
              Lapisan &amp; Penanda
            </span>
            <ul className="flex flex-col gap-2">
              <li className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full border-2 border-accent bg-accent/15"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-slate-800">Radius Buffer</span>
                </span>
                <span className="font-mono text-[10.5px] text-slate-600">Area</span>
              </li>

              <li className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full bg-accent ring-2 ring-accent/25"
                    aria-hidden="true"
                  />
                  <span className="font-medium text-slate-800">Lokasi Anda</span>
                </span>
                <span className="font-mono text-[10.5px] text-slate-600">GPS</span>
              </li>

              <li className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <span className="flex items-center -space-x-1" aria-hidden="true">
                    {QUADRANT_SWATCHES.map((q) => (
                      <span
                        key={q.code}
                        className={cn("h-2.5 w-2.5 rounded-full ring-1 ring-white", q.color)}
                      />
                    ))}
                  </span>
                  <span className="font-medium text-slate-800">Kompetitor</span>
                </span>
                <span className="font-mono text-[10.5px] text-slate-600">4 Kuadran</span>
              </li>

              <li className="flex flex-col gap-1.5 pt-0.5">
                <span className="font-medium text-slate-800">Fasilitas Penunjang</span>
                <div className="grid grid-cols-3 gap-1 text-[10.5px] font-medium text-slate-700">
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 border border-slate-200 px-1.5 py-1">
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded bg-[#4338CA] text-white">
                      <GraduationCap className="h-2.5 w-2.5" strokeWidth={2.25} aria-hidden="true" />
                    </span>
                    <span className="truncate">Edukasi</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 border border-slate-200 px-1.5 py-1">
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded bg-[#B45309] text-white">
                      <ShoppingBag className="h-2.5 w-2.5" strokeWidth={2.25} aria-hidden="true" />
                    </span>
                    <span className="truncate">Mall</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md bg-slate-50 border border-slate-200 px-1.5 py-1">
                    <span className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded bg-[#047857] text-white">
                      <TrainFront className="h-2.5 w-2.5" strokeWidth={2.25} aria-hidden="true" />
                    </span>
                    <span className="truncate">Transit</span>
                  </span>
                </div>
              </li>
            </ul>
          </div>
        </div>
      )}
    </aside>
  );
}
