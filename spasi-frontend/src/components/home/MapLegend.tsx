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

export function MapLegend({ isPanelOpen = false }: { isPanelOpen?: boolean }) {
  const [isExpanded, setIsExpanded] = React.useState(true);

  return (
    <aside
      aria-label="Legenda Kelayakan dan Lapisan Peta"
      className={cn(
        "pointer-events-auto fixed bottom-4 right-4 z-30 w-[288px] rounded-2xl ring-1 ring-slate-950/10 bg-white/95 backdrop-blur-[2px] shadow-hud select-none overflow-hidden",
        isPanelOpen && "max-[899px]:hidden"
      )}
    >
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        aria-controls="map-legend-body"
        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent"
      >
        <span className="font-display text-type-body font-semibold text-slate-900">
          Legenda Peta
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-slate-500 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
            !isExpanded && "rotate-180"
          )}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </button>

      <div
        id="map-legend-body"
        aria-hidden={!isExpanded}
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
          isExpanded
            ? "grid-rows-[1fr] opacity-100"
            : "grid-rows-[0fr] opacity-0 pointer-events-none invisible"
        )}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-4 pt-1 flex flex-col gap-4 text-type-label">
            <div className="flex flex-col gap-2">
              <span className="text-type-label font-semibold text-slate-500">
                Kelayakan Lokasi
              </span>
              <ul className="flex flex-col gap-2">
                {TIERS.map(({ label, threshold, key }) => {
                  const palette = FEASIBILITY_PALETTE[key];
                  return (
                    <li key={key} className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            "h-2.5 w-2.5 shrink-0 rounded-full",
                            palette.dotClass
                          )}
                          aria-hidden="true"
                        />
                        <span className="font-medium text-slate-800 truncate">{label}</span>
                      </span>
                      <span className="font-sans tabular-nums text-type-label font-medium text-slate-500 shrink-0">
                        {threshold}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-type-label font-semibold text-slate-500">
                Lapisan &amp; Penanda
              </span>
              <ul className="flex flex-col gap-2">
                <li className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 shrink-0 rounded-full border-2 border-accent ring-1 ring-slate-950/35 bg-accent/20"
                      aria-hidden="true"
                    />
                    <span className="font-medium text-slate-800">Radius Buffer</span>
                  </span>
                  <span className="font-sans text-type-label text-slate-500">Area</span>
                </li>

                <li className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2.5">
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-full bg-accent border-2 border-white ring-2 ring-slate-950/60"
                      aria-hidden="true"
                    />
                    <span className="font-medium text-slate-800">Lokasi Anda</span>
                  </span>
                  <span className="font-sans text-type-label text-slate-500">GPS</span>
                </li>

                <li className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2.5">
                    <span className="flex items-center -space-x-1" aria-hidden="true">
                      {QUADRANT_SWATCHES.map((q) => (
                        <span
                          key={q.code}
                          className={cn("h-2.5 w-2.5 rounded-full border border-white ring-1 ring-slate-950/40", q.color)}
                        />
                      ))}
                    </span>
                    <span className="font-medium text-slate-800">Kompetitor</span>
                  </span>
                  <span className="font-sans text-type-label text-slate-500">4 Kuadran</span>
                </li>

                <li className="flex flex-col gap-2 pt-0.5">
                  <span className="font-medium text-slate-800">Fasilitas Penunjang</span>
                  <div className="flex items-center justify-between gap-2 text-type-label font-medium text-slate-700">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#4338CA] text-white">
                        <GraduationCap className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <span>Edukasi</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#B45309] text-white">
                        <ShoppingBag className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <span>Mall</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#047857] text-white">
                        <TrainFront className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <span>Transit</span>
                    </span>
                  </div>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
