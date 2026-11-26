"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, ChevronDown, Layers, Locate, Minus, Plus } from "lucide-react";
import type { BasemapId, MapLayerVisibility } from "./FullMapWrapper";
import { cn } from "@/lib/utils";

export interface MapShortcutsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onMyLocation: () => void;
  layerVisibility: MapLayerVisibility;
  onToggleLayer: (key: keyof MapLayerVisibility) => void;
  basemap: BasemapId;
  onBasemapChange: (basemap: BasemapId) => void;
  competitorCount?: number;
  anchorCount?: number;
  quadrantCount?: number;
}

const BASEMAP_OPTIONS: { id: BasemapId; label: string; short: string }[] = [
  { id: "carto-voyager", label: "CARTO Voyager", short: "CARTO Voyager" },
  { id: "osm-standard", label: "OSM Standard", short: "OSM Standard" },
  { id: "carto-positron", label: "CARTO Positron", short: "CARTO Positron" },
  { id: "esri-satellite", label: "Esri Satelit", short: "Esri Satelit" },
];

export function MapShortcuts({
  onZoomIn,
  onZoomOut,
  onMyLocation,
  layerVisibility,
  onToggleLayer,
  basemap,
  onBasemapChange,
  competitorCount = 0,
  anchorCount = 0,
  quadrantCount = 0,
}: MapShortcutsProps) {
  const [isLayersOpen, setIsLayersOpen] = React.useState(false);
  const [isBasemapMenuOpen, setIsBasemapMenuOpen] = React.useState(false);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  React.useEffect(() => {
    if (!isLayersOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsLayersOpen(false);
        setIsBasemapMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsLayersOpen(false);
        setIsBasemapMenuOpen(false);
      }
    };

    window.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isLayersOpen]);

  const activeBasemapOption =
    BASEMAP_OPTIONS.find((opt) => opt.id === basemap) ?? BASEMAP_OPTIONS[0];

  const layerRows: {
    key: keyof MapLayerVisibility;
    label: string;
    count: number;
  }[] = [
    { key: "competitors", label: "Titik Kompetitor", count: competitorCount },
    { key: "anchors", label: "Fasilitas Penunjang", count: anchorCount },
    { key: "quadrants", label: "Batas 4 Kuadran", count: quadrantCount },
  ];

  return (
    <div
      ref={containerRef}
      aria-label="Kontrol Pintasan Peta"
      className="pointer-events-auto fixed right-4 top-4 z-30 flex items-start gap-2.5 select-none"
    >
      <AnimatePresence>
        {isLayersOpen && (
          <motion.div
            id="map-layers-popover"
            role="region"
            aria-label="Pengaturan Lapisan Peta"
            initial={{
              opacity: 0,
              transform: reduceMotion ? "none" : "translateX(6px) scale(0.96)",
            }}
            animate={{
              opacity: 1,
              transform: "translateX(0px) scale(1)",
            }}
            exit={{
              opacity: 0,
              transform: reduceMotion ? "none" : "translateX(4px) scale(0.97)",
            }}
            transition={{
              duration: reduceMotion ? 0.12 : 0.17,
              ease: [0.23, 1, 0.32, 1],
            }}
            className="w-[292px] sm:w-[312px] origin-top-right rounded-2xl ring-1 ring-slate-950/10 bg-white/95 backdrop-blur-[2px] shadow-hud p-5 flex flex-col gap-4"
          >
            <h3 className="font-display text-type-body font-semibold text-slate-900">
              Lapisan Peta
            </h3>

            <div className="flex flex-col gap-2">
              {layerRows.map(({ key, label, count }) => {
                const checked = layerVisibility[key];
                const inputId = `layer-toggle-${key}`;

                return (
                  <label
                    key={key}
                    htmlFor={inputId}
                    className="group flex items-center justify-between gap-3 rounded-xl px-2 py-2 -mx-2 cursor-pointer hover:bg-slate-100/80 transition-colors"
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={checked}
                        onChange={() => onToggleLayer(key)}
                        className="sr-only peer"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-[background-color,border-color] duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-accent peer-focus-visible:ring-offset-1",
                          checked
                            ? "bg-accent border-accent text-white"
                            : "bg-white border-slate-300 text-transparent group-hover:border-slate-400"
                        )}
                      >
                        <Check className="h-4 w-4" strokeWidth={1.75} />
                      </span>
                      <span className="text-type-body font-medium text-slate-900 truncate">
                        {label}
                      </span>
                    </span>
                    <span className="font-sans tabular-nums text-type-label font-semibold text-slate-500 shrink-0">
                      {count}
                    </span>
                  </label>
                );
              })}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setIsBasemapMenuOpen((prev) => !prev)}
                aria-expanded={isBasemapMenuOpen}
                className="flex w-full items-center justify-between gap-2 rounded-xl bg-slate-50/90 px-3.5 py-2.5 text-left hover:bg-slate-100 active:scale-[0.98] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <span className="text-type-label font-medium text-slate-600">Basemap</span>
                <span className="inline-flex items-center gap-1.5 font-sans text-type-label font-semibold text-slate-900">
                  <span>{activeBasemapOption.short}</span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 text-slate-500 transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                      isBasemapMenuOpen && "rotate-180"
                    )}
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                </span>
              </button>

              <div
                aria-hidden={!isBasemapMenuOpen}
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]",
                  isBasemapMenuOpen
                    ? "grid-rows-[1fr] opacity-100 mt-2"
                    : "grid-rows-[0fr] opacity-0 pointer-events-none invisible"
                )}
              >
                <div className="overflow-hidden">
                  <div
                    role="radiogroup"
                    aria-label="Pilih gaya basemap"
                    className="grid grid-cols-1 gap-1 rounded-xl bg-slate-50/90 p-1.5"
                  >
                    {BASEMAP_OPTIONS.map((option) => {
                      const isActive = option.id === basemap;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="radio"
                          aria-checked={isActive}
                          tabIndex={isBasemapMenuOpen ? 0 : -1}
                          onClick={() => {
                            onBasemapChange(option.id);
                            setIsBasemapMenuOpen(false);
                          }}
                          className={cn(
                            "flex items-center justify-between rounded-lg px-3 py-2 text-type-label font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                            isActive
                              ? "bg-accent-soft text-accent font-semibold"
                              : "text-slate-700 hover:bg-white hover:text-slate-900"
                          )}
                        >
                          <span>{option.label}</span>
                          {isActive && <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col rounded-2xl ring-1 ring-slate-950/10 bg-white/95 backdrop-blur-[2px] shadow-hud overflow-hidden p-1 gap-0.5">
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Perbesar peta"
          title="Perbesar peta"
          className="flex min-h-[38px] min-w-[38px] h-9 w-9 items-center justify-center rounded-xl text-slate-800 hover:text-accent hover:bg-accent-soft/70 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <div className="h-px w-6 mx-auto bg-slate-100" aria-hidden="true" />

        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Perkecil peta"
          title="Perkecil peta"
          className="flex min-h-[38px] min-w-[38px] h-9 w-9 items-center justify-center rounded-xl text-slate-800 hover:text-accent hover:bg-accent-soft/70 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Minus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <div className="h-px w-6 mx-auto bg-slate-100" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setIsLayersOpen((prev) => !prev)}
          aria-label="Pengaturan lapisan peta"
          aria-expanded={isLayersOpen}
          aria-controls="map-layers-popover"
          title="Lapisan Peta"
          className={cn(
            "flex min-h-[38px] min-w-[38px] h-9 w-9 items-center justify-center rounded-xl active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            isLayersOpen
              ? "bg-accent-soft text-accent"
              : "text-slate-800 hover:text-accent hover:bg-accent-soft/70"
          )}
        >
          <Layers className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <div className="h-px w-6 mx-auto bg-slate-100" aria-hidden="true" />

        <button
          type="button"
          onClick={onMyLocation}
          aria-label="Arahkan ke lokasi saya"
          title="Arahkan ke lokasi saya"
          className="flex min-h-[38px] min-w-[38px] h-9 w-9 items-center justify-center rounded-xl text-slate-800 hover:text-accent hover:bg-accent-soft/70 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Locate className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
