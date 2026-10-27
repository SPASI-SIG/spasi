"use client";

import { Locate, Minus, Plus } from "lucide-react";

export interface MapShortcutsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onMyLocation: () => void;
}

export function MapShortcuts({
  onZoomIn,
  onZoomOut,
  onMyLocation,
}: MapShortcutsProps) {
  return (
    <div
      aria-label="Kontrol Pintasan Peta"
      className="pointer-events-auto fixed right-4 top-4 z-30 flex flex-col items-center gap-2 select-none"
    >
      <div className="flex flex-col rounded-2xl border border-slate-200/80 bg-white/90 backdrop-blur-md shadow-floating overflow-hidden">
        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Perbesar peta"
          title="Perbesar peta"
          className="flex min-h-[40px] min-w-[40px] h-10 w-10 items-center justify-center text-slate-700 hover:text-blue-600 hover:bg-slate-100/60 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Plus className="h-4 w-4" strokeWidth={1.25} aria-hidden="true" />
        </button>

        <div className="h-px w-full bg-slate-200/80" aria-hidden="true" />

        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Perkecil peta"
          title="Perkecil peta"
          className="flex min-h-[40px] min-w-[40px] h-10 w-10 items-center justify-center text-slate-700 hover:text-blue-600 hover:bg-slate-100/60 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Minus className="h-4 w-4" strokeWidth={1.25} aria-hidden="true" />
        </button>

        <div className="h-px w-full bg-slate-200/80" aria-hidden="true" />

        <button
          type="button"
          onClick={onMyLocation}
          aria-label="Arahkan ke lokasi saya"
          title="Arahkan ke lokasi saya"
          className="flex min-h-[40px] min-w-[40px] h-10 w-10 items-center justify-center text-slate-700 hover:text-blue-600 hover:bg-slate-100/60 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Locate className="h-4 w-4" strokeWidth={1.25} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
