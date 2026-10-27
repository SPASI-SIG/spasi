"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PanelHeroProps {
  eyebrow: string;
  title: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  onClose: () => void;
  className?: string;
}

const HERO_GRADIENT =
  "linear-gradient(to bottom, #22265E 0%, #2A3378 34%, #3B4EA8 58%, #5766C4 72%, #9BA5E9 86%, #DFE4FA 95%, rgba(255,255,255,0) 100%)";

export function PanelHero({ eyebrow, title, meta, actions, onClose, className }: PanelHeroProps) {
  return (
    <header
      className={cn("relative px-8 pt-6 pb-14", className)}
      style={{ background: HERO_GRADIENT }}
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-200/90">
          {eyebrow}
        </span>
        <div className="flex items-center gap-2">
          {actions}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white/80 backdrop-blur-sm hover:bg-white/20 hover:text-white active:scale-[0.97] transition-[background-color,color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <X className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <h2 className="mt-6 font-display text-[24px] sm:text-[28px] font-bold leading-[1.2] tracking-wide text-white [text-wrap:balance] break-words">
        {title}
      </h2>

      {meta && (
        <div className="mt-3 text-[14px] leading-relaxed text-blue-100/90 [text-wrap:pretty]">
          {meta}
        </div>
      )}
    </header>
  );
}
