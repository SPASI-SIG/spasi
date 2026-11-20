"use client";

import * as React from "react";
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
      {isLayersOpen && (
        <div
          id="map-layers-popover"
          role="region"
          aria-label="Pengaturan Lapisan Peta"
          className="w-[276px] sm:w-[296px] rounded-2xl border border-slate-300/90 bg-white/95 backdrop-blur-md ring-1 ring-slate-900/10 shadow-hud p-4 flex flex-col gap-3 animate-in fade-in zoom-in-95 duration-150 origin-top-right"
        >
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-600">
            Lapisan Peta
          </span>

          <div className="flex flex-col gap-2">
            {layerRows.map(({ key, label, count }) => {
              const checked = layerVisibility[key];
              const inputId = `layer-toggle-${key}`;

              return (
                <label
                  key={key}
                  htmlFor={inputId}
                  className="group flex items-center justify-between gap-3 rounded-xl px-1.5 py-1.5 -mx-1.5 cursor-pointer hover:bg-slate-100/80 transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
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
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} />
                    </span>
                    <span className="text-[13px] font-semibold text-slate-900 truncate">
                      {label}
                    </span>
                  </span>
                  <span className="font-mono tabular-nums text-[12px] font-semibold text-slate-600 shrink-0">
                    {count}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="pt-1 border-t border-slate-200/80">
            <button
              type="button"
              onClick={() => setIsBasemapMenuOpen((prev) => !prev)}
              aria-expanded={isBasemapMenuOpen}
              className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-300/90 bg-slate-50/80 px-3 py-2 text-left hover:bg-slate-100/80 hover:border-slate-400 active:scale-[0.98] transition-[background-color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <span className="text-[12px] font-medium text-slate-600">Basemap</span>
              <span className="inline-flex items-center gap-1.5 font-mono text-[12px] font-semibold text-slate-900">
                <span>{activeBasemapOption.short}</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-slate-600 transition-transform duration-150",
                    isBasemapMenuOpen && "rotate-180"
                  )}
                  strokeWidth={2}
                  aria-hidden="true"
                />
              </span>
            </button>

            {isBasemapMenuOpen && (
              <div
                role="radiogroup"
                aria-label="Pilih gaya basemap"
                className="mt-2 grid grid-cols-1 gap-1 rounded-xl border border-slate-200 bg-slate-50/70 p-1.5"
              >
                {BASEMAP_OPTIONS.map((option) => {
                  const isActive = option.id === basemap;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      onClick={() => {
                        onBasemapChange(option.id);
                        setIsBasemapMenuOpen(false);
                      }}
                      className={cn(
                        "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                        isActive
                          ? "bg-accent-soft text-accent font-semibold ring-1 ring-inset ring-accent-border"
                          : "text-slate-700 hover:bg-white hover:text-slate-900"
                      )}
                    >
                      <span>{option.label}</span>
                      {isActive && <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col rounded-2xl border border-slate-300/90 bg-white/95 backdrop-blur-md ring-1 ring-slate-900/10 shadow-hud overflow-hidden p-1 gap-0.5">
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Perbesar peta"
          title="Perbesar peta"
          className="flex min-h-[38px] min-w-[38px] h-9 w-9 items-center justify-center rounded-xl text-slate-800 hover:text-accent hover:bg-accent-soft/70 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="h-px w-6 mx-auto bg-slate-200" aria-hidden="true" />

        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Perkecil peta"
          title="Perkecil peta"
          className="flex min-h-[38px] min-w-[38px] h-9 w-9 items-center justify-center rounded-xl text-slate-800 hover:text-accent hover:bg-accent-soft/70 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Minus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="h-px w-6 mx-auto bg-slate-200" aria-hidden="true" />

        <button
          type="button"
          onClick={() => setIsLayersOpen((prev) => !prev)}
          aria-label="Pengaturan lapisan peta"
          aria-expanded={isLayersOpen}
          aria-controls="map-layers-popover"
          title="Lapisan Peta"
          className={cn(
            "flex min-h-[38px] min-w-[38px] h-9 w-9 items-center justify-center rounded-xl active:scale-[0.97] transition-[color,background-color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            isLayersOpen
              ? "bg-accent-soft text-accent ring-1 ring-inset ring-accent-border"
              : "text-slate-800 hover:text-accent hover:bg-accent-soft/70"
          )}
        >
          <Layers className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>

        <div className="h-px w-6 mx-auto bg-slate-200" aria-hidden="true" />

        <button
          type="button"
          onClick={onMyLocation}
          aria-label="Arahkan ke lokasi saya"
          title="Arahkan ke lokasi saya"
          className="flex min-h-[38px] min-w-[38px] h-9 w-9 items-center justify-center rounded-xl text-slate-800 hover:text-accent hover:bg-accent-soft/70 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Locate className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
