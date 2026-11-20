"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Check,
  ChevronDown,
  Copy,
  Crosshair,
  ExternalLink,
  MapPin,
  Radar,
  X,
} from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import type { SpatialScanResult } from "@/types/scan";
import type { BusinessType } from "@/types/spatial";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { formatBalancedText, cn } from "@/lib/utils";

export interface StatusBarProps {
  selectedItem: RecentAnalysis | null;
  items?: RecentAnalysis[];
  onSelect?: (id: string) => void;
  onRecenter: () => void;
  isPickingLocation?: boolean;
  onCancelPick?: () => void;
  scanResult?: SpatialScanResult | null;
  onOpenScanResults?: () => void;
  onDismissScan?: () => void;
}

const SECTOR_SHORT: Record<BusinessType, string> = {
  fnb: "F&B",
  retail: "Ritel",
  services: "Jasa",
};

export function StatusBar({
  selectedItem,
  items = [],
  onSelect,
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
  const shouldReduceMotion = useReducedMotion();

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
      <div
        role="status"
        aria-live="polite"
        className="fixed top-[84px] min-[900px]:top-4 left-1/2 min-[900px]:left-[calc(50%+228px)] xl:left-1/2 -translate-x-1/2 z-40 pointer-events-auto flex items-center gap-3 rounded-full bg-slate-900/95 backdrop-blur-md text-white px-4 py-2 shadow-hud border border-slate-700 ring-1 ring-white/10 text-xs sm:text-[13px] max-w-[calc(100vw-32px)]"
      >
        <Crosshair className="h-4 w-4 text-emerald-400 shrink-0" strokeWidth={2} aria-hidden="true" />
        <span className="font-medium truncate">
          Klik titik mana saja di peta Kota Bogor untuk menentukan lokasi
        </span>
        {onCancelPick && (
          <button
            type="button"
            onClick={onCancelPick}
            className="shrink-0 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white hover:bg-white/25 active:scale-[0.97] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Batal
          </button>
        )}
      </div>
    );
  }

  if (scanResult) {
    return (
      <div
        role="region"
        aria-label="Ringkasan hasil scan 4 kuadran"
        className="fixed top-[84px] min-[900px]:top-4 left-1/2 min-[900px]:left-[calc(50%+228px)] xl:left-1/2 -translate-x-1/2 z-40 pointer-events-auto flex flex-wrap items-center gap-2.5 sm:gap-3 rounded-full bg-white/95 backdrop-blur-md px-4 py-2 shadow-hud border border-slate-300/90 ring-1 ring-slate-900/10 text-slate-900 text-xs max-w-[calc(100vw-32px)]"
      >
        <div className="flex items-center gap-1.5">
          <Radar className="h-4 w-4 text-accent shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="font-semibold text-slate-900">Scan 4 Kuadran</span>
        </div>

        <div className="hidden md:flex items-center gap-1 font-mono tabular-nums text-[11px]">
          <span className="px-1.5 py-0.5 rounded-md bg-blue-50 text-blue-800 font-semibold border border-blue-200/80">
            NE {scanResult.quadrants.NE.raw_count}
          </span>
          <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200/80">
            NW {scanResult.quadrants.NW.raw_count}
          </span>
          <span className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-800 font-semibold border border-amber-200/80">
            SW {scanResult.quadrants.SW.raw_count}
          </span>
          <span className="px-1.5 py-0.5 rounded-md bg-purple-50 text-purple-800 font-semibold border border-purple-200/80">
            SE {scanResult.quadrants.SE.raw_count}
          </span>
        </div>

        {onOpenScanResults && (
          <button
            type="button"
            onClick={onOpenScanResults}
            className="rounded-full bg-accent-soft border border-accent-border px-2.5 py-1 text-xs font-semibold text-accent hover:bg-accent hover:text-white active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {scanResult.total_unique_points} POI
          </button>
        )}

        {onDismissScan && (
          <button
            type="button"
            onClick={onDismissScan}
            aria-label="Tutup tampilan hasil scan"
            className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
          </button>
        )}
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
  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;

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
      className="fixed top-[84px] min-[900px]:top-4 left-1/2 min-[900px]:left-[calc(50%+228px)] xl:left-1/2 -translate-x-1/2 z-30 pointer-events-auto"
    >
      <AnimatePresence mode="wait">
        {!isExpanded ? (
          <motion.button
            key="collapsed"
            type="button"
            onClick={() => setIsExpanded(true)}
            aria-expanded={false}
            aria-label={`Lokasi aktif: ${selectedItem.title}, radius ${radiusLabel}. Klik untuk ganti lokasi atau salin koordinat.`}
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            style={{ transformOrigin: "top center" }}
            className="group flex min-h-[40px] items-center gap-2 rounded-full bg-white/95 backdrop-blur-md border border-slate-300/90 ring-1 ring-slate-900/10 px-3.5 py-1.5 shadow-hud text-slate-900 font-semibold text-xs sm:text-[13px] hover:bg-white hover:border-slate-400 active:scale-[0.97] transition-[background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1"
          >
            <MapPin className="h-4 w-4 text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate max-w-[160px] sm:max-w-[240px]">
              {shortTitle}
            </span>
            <span className="hidden sm:inline-flex items-center rounded-full bg-slate-100 border border-slate-200 px-2 py-0.5 font-mono tabular-nums text-[11px] font-medium text-slate-700">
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
            key="expanded"
            role="region"
            aria-label="Pengalih cepat dan telemetri lokasi"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={{
              duration: shouldReduceMotion ? 0.05 : 0.2,
              ease: [0.32, 0.72, 0, 1],
            }}
            style={{ transformOrigin: "top center" }}
            className="w-[340px] sm:w-[400px] max-w-[calc(100vw-32px)] rounded-2xl bg-white/95 backdrop-blur-md border border-slate-300/90 ring-1 ring-slate-900/10 shadow-hud p-4 flex flex-col gap-3.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent-soft border border-accent-border text-accent mt-0.5">
                  <MapPin className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                </div>
                <div className="flex flex-col min-w-0">
                  <h3 className="font-display text-[15px] font-bold tracking-tight text-slate-900 leading-snug break-words">
                    {formatBalancedText(selectedItem.title)}
                  </h3>
                  <p className="text-[12px] text-slate-600 leading-normal line-clamp-1 mt-0.5">
                    {selectedItem.address}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsExpanded(false)}
                aria-label="Tutup panel telemetri"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[12px]">
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 flex flex-col justify-between gap-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-600 font-medium text-[11px]">Koordinat</span>
                  <button
                    type="button"
                    onClick={() => void handleCopyCoords()}
                    aria-label="Salin koordinat"
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-semibold text-accent hover:bg-accent-soft transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {copiedCoords ? (
                      <>
                        <Check className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                        <span>Salin</span>
                      </>
                    )}
                  </button>
                </div>
                <span className="font-mono tabular-nums text-slate-900 text-[11.5px] font-semibold">
                  {coordsString}
                </span>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 flex flex-col justify-between gap-1">
                <span className="text-slate-600 font-medium text-[11px]">Cakupan Buffer</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 text-[11.5px]">
                  {selectedItem.radius_meters.toLocaleString("id-ID")}m{" "}
                  <span className="text-slate-600 font-normal">({areaKm2} km²)</span>
                </span>
              </div>
            </div>

            {items.length > 1 && onSelect && (
              <div className="flex flex-col gap-1.5 border-t border-slate-200/80 pt-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  Ganti Lokasi Cepat
                </span>
                <div className="flex flex-col gap-1 max-h-[152px] overflow-y-auto scroll-thin pr-0.5">
                  {items.map((item) => {
                    const isCurrent = item.analysis_id === selectedItem.analysis_id;
                    const itemPalette =
                      FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];
                    const itemShortTitle = item.title.split("—")[0].trim();

                    return (
                      <button
                        key={item.analysis_id}
                        type="button"
                        onClick={() => {
                          onSelect(item.analysis_id);
                          setIsExpanded(false);
                        }}
                        aria-current={isCurrent ? "true" : undefined}
                        className={cn(
                          "flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-[background-color,color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                          isCurrent
                            ? "bg-accent-soft text-accent font-semibold ring-1 ring-inset ring-accent-border"
                            : "text-slate-800 hover:bg-slate-100"
                        )}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={cn("h-2 w-2 rounded-full shrink-0", itemPalette.dotClass)}
                            aria-hidden="true"
                          />
                          <span className="truncate">{itemShortTitle}</span>
                          <span className="shrink-0 rounded bg-white/80 border border-slate-200 px-1.5 py-0.2 text-[10px] font-medium text-slate-600">
                            {SECTOR_SHORT[item.business_type]}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums text-[11px] font-semibold shrink-0 text-slate-700">
                          {formatScore(item.score)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 pt-1 border-t border-slate-200/80">
              <button
                type="button"
                aria-label="Pusatkan peta"
                onClick={() => {
                  onRecenter();
                  setIsExpanded(false);
                }}
                className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-accent-border bg-accent-soft text-xs font-semibold text-accent hover:bg-accent hover:text-white active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Crosshair className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Pusatkan Peta</span>
              </button>

              <a
                href={streetViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Buka Google Street View di tab baru"
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Street View</span>
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
