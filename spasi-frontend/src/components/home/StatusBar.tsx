"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Crosshair, MapPin, X } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { formatBalancedText, cn } from "@/lib/utils";

export interface StatusBarProps {
  selectedItem: RecentAnalysis | null;
  onRecenter: () => void;
}

export function StatusBar({ selectedItem, onRecenter }: StatusBarProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();

  React.useEffect(() => {
    if (!isExpanded) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsExpanded(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsExpanded(false);
      }
    };

    window.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isExpanded]);

  if (!selectedItem) return null;

  const [lat, lng] = selectedItem.coordinates;
  const radiusKm = selectedItem.radius_meters / 1000;
  const areaKm2 = (Math.PI * radiusKm * radiusKm).toFixed(2).replace(".", ",");
  const palette = FEASIBILITY_PALETTE[selectedItem.classification] ?? FEASIBILITY_PALETTE["Layak"];
  const shortTitle = selectedItem.title.split("—")[0].trim();

  return (
    <div
      ref={containerRef}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-auto"
    >
      <AnimatePresence mode="wait">
        {!isExpanded ? (
          <motion.button
            key="collapsed"
            type="button"
            onClick={() => setIsExpanded(true)}
            aria-expanded={false}
            aria-label={`Lokasi aktif: ${selectedItem.title}. Klik untuk detail telemetri.`}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            style={{ transformOrigin: "top center" }}
            className="group flex items-center gap-2 rounded-full bg-white/90 backdrop-blur-md border border-slate-200/80 px-4 py-2 shadow-floating text-slate-900 font-semibold text-xs sm:text-[13px] hover:bg-white active:scale-[0.97] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <MapPin className="h-3.5 w-3.5 text-blue-600 shrink-0" strokeWidth={1.25} aria-hidden="true" />
            <span className="truncate max-w-[200px] sm:max-w-[320px]">
              {shortTitle}
            </span>
            <ChevronDown
              className="h-3.5 w-3.5 text-slate-400 shrink-0 transition-transform duration-150 group-hover:translate-y-0.5"
              strokeWidth={1.25}
              aria-hidden="true"
            />
          </motion.button>
        ) : (
          <motion.div
            key="expanded"
            role="region"
            aria-label="Detail telemetri spasial lokasi"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{
              duration: shouldReduceMotion ? 0.05 : 0.2,
              ease: [0.32, 0.72, 0, 1],
            }}
            style={{ transformOrigin: "top center" }}
            className="w-[360px] sm:w-[420px] rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-floating p-4 flex flex-col gap-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 mt-0.5">
                  <MapPin className="h-4 w-4" strokeWidth={1.25} />
                </div>
                <div className="flex flex-col min-w-0">
                  <h3 className="text-[14px] font-semibold text-slate-900 leading-snug break-words">
                    {formatBalancedText(selectedItem.title)}
                  </h3>
                  <p className="text-[12px] text-slate-500 leading-normal line-clamp-1 mt-0.5">
                    {selectedItem.address}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                aria-label="Tutup detail status"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <X className="h-4 w-4" strokeWidth={1.25} />
              </button>
            </div>

            <div className="h-px bg-slate-200/80 w-full" aria-hidden="true" />

            <div className="grid grid-cols-2 gap-2 text-[12px]">
              <div className="rounded-xl bg-slate-50 p-2.5 flex flex-col justify-between">
                <span className="text-slate-500 font-medium">Koordinat</span>
                <span className="font-mono tabular-nums text-slate-800 text-[11px] font-semibold mt-1">
                  LAT {lat.toFixed(4)}<br />LNG {lng.toFixed(4)}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 p-2.5 flex flex-col justify-between">
                <span className="text-slate-500 font-medium">Status Validasi</span>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-semibold text-emerald-700 text-[12px]">Analisis Valid</span>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-2.5 flex flex-col justify-between">
                <span className="text-slate-500 font-medium">Radius Buffer</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 mt-1">
                  {selectedItem.radius_meters.toLocaleString("id-ID")}m
                  <span className="text-[11px] text-slate-500 font-normal ml-1">({areaKm2} km²)</span>
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 p-2.5 flex flex-col justify-between">
                <span className="text-slate-500 font-medium">Skor Kelayakan</span>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={cn("h-2 w-2 rounded-full", palette.dotClass)} />
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatScore(selectedItem.score)}
                    <span className="text-slate-400 font-normal text-[11px]">/100</span>
                  </span>
                  <span className="text-[10px] font-medium text-slate-600 truncate ml-0.5">
                    ({selectedItem.classification})
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-1 flex items-center justify-end">
              <button
                type="button"
                aria-label="Pusatkan peta"
                onClick={() => {
                  onRecenter();
                  setIsExpanded(false);
                }}
                className="w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-blue-200/80 bg-blue-50/70 text-xs font-semibold text-blue-700 hover:bg-blue-100 hover:text-blue-900 active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <Crosshair className="h-3.5 w-3.5 text-blue-600" strokeWidth={1.25} aria-hidden="true" />
                <span>Pusatkan Peta</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
