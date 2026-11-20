"use client";

import * as React from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PanelHeroProps {
  eyebrow?: string;
  title: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  onClose: () => void;
  className?: string;
}

const HERO_GRADIENT =
  "linear-gradient(to bottom, #161B47 0%, #1C2560 44%, #283C8F 76%, #4560B8 92%, #EEF3FE 100%)";

export function PanelHero({ eyebrow, title, meta, actions, onClose, className }: PanelHeroProps) {
  return (
    <header
      className={cn("relative px-6 pt-5 pb-12", className)}
      style={{ background: HERO_GRADIENT }}
    >
      <div className="flex items-center justify-between gap-3">
        {eyebrow ? (
          <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-blue-100">
            {eyebrow}
          </span>
        ) : (
          <span />
        )}
        <div className="flex items-center gap-2">
          {actions}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-sm hover:bg-white/25 active:scale-[0.97] transition-[background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      <h2 className="mt-3.5 font-display text-[22px] sm:text-[24px] font-bold leading-[1.2] tracking-tight text-white [text-wrap:balance] break-words">
        {title}
      </h2>

      {meta && (
        <div className="mt-2 text-[13px] leading-relaxed text-blue-100/95 [text-wrap:pretty]">
          {meta}
        </div>
      )}
    </header>
  );
}
