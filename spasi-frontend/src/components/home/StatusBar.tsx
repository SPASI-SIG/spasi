"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ChevronDown, Copy, Crosshair, MapPin, Radar, X } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import type { SpatialScanResult } from "@/types/scan";
import { formatBalancedText } from "@/lib/utils";

export interface StatusBarProps {
  selectedItem: RecentAnalysis | null;
  onRecenter: () => void;
  isPickingLocation?: boolean;
  onCancelPick?: () => void;
  scanResult?: SpatialScanResult | null;
  onOpenScanResults?: () => void;
  onDismissScan?: () => void;
}

export function StatusBar({
  selectedItem,
  onRecenter,
  isPickingLocation = false,
  onCancelPick,
  scanResult = null,
  onOpenScanResults,
  onDismissScan,
}: StatusBarProps) {
  const [isExpanded, setIsExpanded] = React.useState(false);
  const [copiedCoords, setCopiedCoords] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const copyTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const reduceMotion = useReducedMotion();

  React.useEffect(() => {
    if (isPickingLocation) {
      setIsExpanded(false);
    }
  }, [isPickingLocation]);

  React.useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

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

  if (isPickingLocation) {
    return (
      <div className="fixed top-[84px] min-[900px]:top-4 left-1/2 min-[900px]:left-[calc(50%+252px)] xl:left-1/2 -translate-x-1/2 z-40 pointer-events-auto max-w-[calc(100vw-32px)]">
        <motion.div
          role="status"
          aria-live="polite"
          initial={{
            opacity: 0,
            transform: reduceMotion ? "none" : "translateY(-4px) scale(0.97)",
          }}
          animate={{
            opacity: 1,
            transform: "translateY(0px) scale(1)",
          }}
          transition={{
            duration: reduceMotion ? 0.12 : 0.16,
            ease: [0.23, 1, 0.32, 1],
          }}
          className="origin-top flex items-center gap-3 rounded-full bg-slate-900/95 backdrop-blur-[2px] text-white px-4 py-2 shadow-hud ring-1 ring-white/15 text-type-label"
        >
          <Crosshair className="h-4 w-4 text-emerald-400 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span className="font-medium truncate">
            Klik titik mana saja di peta Kota Bogor untuk menentukan lokasi
          </span>
          {onCancelPick && (
            <button
              type="button"
              onClick={onCancelPick}
              className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-type-label font-semibold text-white hover:bg-white/25 active:scale-[0.97] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Batal
            </button>
          )}
        </motion.div>
      </div>
    );
  }

  if (scanResult) {
    return (
      <div className="fixed top-[84px] min-[900px]:top-4 left-1/2 min-[900px]:left-[calc(50%+252px)] xl:left-1/2 -translate-x-1/2 z-40 pointer-events-auto max-w-[calc(100vw-32px)]">
        <motion.div
          role="region"
          aria-label="Ringkasan hasil scan 4 kuadran"
          initial={{
            opacity: 0,
            transform: reduceMotion ? "none" : "translateY(-4px) scale(0.97)",
          }}
          animate={{
            opacity: 1,
            transform: "translateY(0px) scale(1)",
          }}
          transition={{
            duration: reduceMotion ? 0.12 : 0.16,
            ease: [0.23, 1, 0.32, 1],
          }}
          className="origin-top flex flex-wrap items-center gap-3 rounded-full bg-white/95 backdrop-blur-[2px] px-4 py-2 shadow-hud ring-1 ring-slate-950/10 text-slate-900 text-type-label"
        >
          <div className="flex items-center gap-2">
            <Radar className="h-4 w-4 text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="font-semibold text-slate-900">Scan 4 Kuadran</span>
          </div>

          <div className="hidden md:flex items-center gap-2.5 font-sans tabular-nums text-type-label font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
              NE {scanResult.quadrants.NE.raw_count}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
              NW {scanResult.quadrants.NW.raw_count}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-600" aria-hidden="true" />
              SW {scanResult.quadrants.SW.raw_count}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-purple-600" aria-hidden="true" />
              SE {scanResult.quadrants.SE.raw_count}
            </span>
          </div>

          {onOpenScanResults && (
            <button
              type="button"
              onClick={onOpenScanResults}
              className="rounded-full bg-accent-soft px-3 py-1 text-type-label font-semibold text-accent hover:bg-accent hover:text-white active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {scanResult.total_unique_points} POI
            </button>
          )}

          {onDismissScan && (
            <button
              type="button"
              onClick={onDismissScan}
              aria-label="Tutup tampilan hasil scan"
              className="flex h-7 w-7 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
        </motion.div>
      </div>
    );
  }

  if (!selectedItem) return null;

  const [lat, lng] = selectedItem.coordinates;
  const coordsString = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  const radiusKm = selectedItem.radius_meters / 1000;
  const radiusLabel = radiusKm >= 1 ? `${radiusKm.toFixed(1)} km` : `${selectedItem.radius_meters} m`;
  const areaKm2 = (Math.PI * radiusKm * radiusKm).toFixed(2).replace(".", ",");
  const shortTitle = selectedItem.title.split("—")[0].trim();

  const handleCopyCoords = async () => {
    try {
      await navigator.clipboard.writeText(coordsString);
      setCopiedCoords(true);
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopiedCoords(false), 1800);
    } catch {
      setCopiedCoords(false);
    }
  };

  return (
    <div
      ref={containerRef}
      className="fixed top-[84px] min-[900px]:top-4 left-1/2 min-[900px]:left-[calc(50%+252px)] xl:left-1/2 -translate-x-1/2 z-30 pointer-events-auto"
    >
      <AnimatePresence mode="wait" initial={false}>
        {!isExpanded ? (
          <motion.button
            key="status-pill"
            type="button"
            onClick={() => setIsExpanded(true)}
            aria-expanded={false}
            aria-label={`Lokasi aktif: ${selectedItem.title}, radius ${radiusLabel}. Klik untuk lihat koordinat atau pusatkan peta.`}
            initial={{
              opacity: 0,
              transform: reduceMotion ? "none" : "translateY(-4px) scale(0.97)",
            }}
            animate={{
              opacity: 1,
              transform: "translateY(0px) scale(1)",
            }}
            exit={{
              opacity: 0,
              transform: reduceMotion ? "none" : "translateY(-4px) scale(0.97)",
            }}
            transition={{
              duration: reduceMotion ? 0.12 : 0.16,
              ease: [0.23, 1, 0.32, 1],
            }}
            className="origin-top group flex min-h-[42px] items-center gap-2.5 rounded-full bg-white/95 backdrop-blur-[2px] ring-1 ring-slate-950/10 px-4 py-1.5 shadow-hud text-slate-900 font-semibold text-type-label hover:bg-white active:scale-[0.97] transition-[background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1"
          >
            <MapPin className="h-4 w-4 text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate max-w-[160px] sm:max-w-[240px]">
              {shortTitle}
            </span>
            <span className="hidden sm:inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 font-sans tabular-nums text-type-label font-medium text-slate-600">
              {radiusLabel}
            </span>
            <ChevronDown
              className="h-4 w-4 text-slate-500 shrink-0 transition-transform duration-150 group-hover:translate-y-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </motion.button>
        ) : (
          <motion.div
            key="status-card"
            role="region"
            aria-label="Telemetri lokasi aktif"
            initial={{
              opacity: 0,
              transform: reduceMotion ? "none" : "translateY(-4px) scale(0.97)",
            }}
            animate={{
              opacity: 1,
              transform: "translateY(0px) scale(1)",
            }}
            exit={{
              opacity: 0,
              transform: reduceMotion ? "none" : "translateY(-4px) scale(0.97)",
            }}
            transition={{
              duration: reduceMotion ? 0.12 : 0.16,
              ease: [0.23, 1, 0.32, 1],
            }}
            className="origin-top w-[340px] sm:w-[416px] max-w-[calc(100vw-32px)] rounded-2xl bg-white/95 backdrop-blur-[2px] ring-1 ring-slate-950/10 shadow-hud p-5 flex flex-col gap-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent mt-0.5">
                  <MapPin className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="flex flex-col min-w-0">
                  <h3 className="font-display text-type-body font-bold text-slate-900 break-words">
                    {formatBalancedText(selectedItem.title)}
                  </h3>
                  <p className="text-type-secondary text-slate-500 line-clamp-1 mt-0.5">
                    {selectedItem.address}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                aria-label="Tutup panel telemetri"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50/90 p-3 flex flex-col justify-between gap-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-500 text-type-label">Koordinat</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyCoords()}
                    aria-label="Salin koordinat"
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-type-label font-semibold text-accent hover:bg-accent-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {copiedCoords ? (
                      <>
                        <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
                <span className="font-mono tabular-nums text-slate-900 text-type-secondary font-semibold">
                  {coordsString}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50/90 p-3 flex flex-col justify-between gap-1.5">
                <span className="text-slate-500 text-type-label">Cakupan Buffer</span>
                <span className="font-sans tabular-nums font-semibold text-slate-900 text-type-secondary">
                  {selectedItem.radius_meters.toLocaleString("id-ID")} m{" "}
                  <span className="text-slate-500 text-type-label font-normal">({areaKm2} km²)</span>
                </span>
              </div>
            </div>

            <button
              type="button"
              aria-label="Pusatkan peta"
              onClick={() => {
                onRecenter();
                setIsExpanded(false);
              }}
              className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-accent-soft text-type-body font-semibold text-accent hover:bg-accent hover:text-white active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Crosshair className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Pusatkan Peta</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
