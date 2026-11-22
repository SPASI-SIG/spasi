"use client";

import * as React from "react";
import { ArrowLeft, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PanelHeroProps {
  eyebrow?: string;
  title: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  onClose: () => void;
  className?: string;
}

export function PanelHero({
  title,
  meta,
  actions,
  onBack,
  backLabel = "Kembali",
  onClose,
  className,
}: PanelHeroProps) {
  return (
    <header
      className={cn(
        "relative shrink-0 h-[124px] flex flex-col justify-center px-[32px] sm:px-[48px]",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={backLabel}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-[0.97] transition-[background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}
          <h2 className="font-display text-type-header font-bold tracking-[-0.015em] text-white line-clamp-2 break-words [text-wrap:balance]">
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {actions}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-[0.97] transition-[background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      {meta && (
        <div className="mt-1.5 text-type-secondary text-blue-100/90 truncate">
          {meta}
        </div>
      )}
    </header>
  );
}
