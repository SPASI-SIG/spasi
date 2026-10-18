import * as React from "react";
import type { FeasibilityClassification } from "@/types/spatial";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { cn } from "@/lib/utils";

export interface ScoreMarkerProps {
  score: number;
  classification: FeasibilityClassification;
  title?: string;
  variant?: "compact" | "callout";
}

export function ScoreMarker({
  score,
  classification,
  title,
  variant = "compact",
}: ScoreMarkerProps) {
  const palette = FEASIBILITY_PALETTE[classification] ?? FEASIBILITY_PALETTE["Layak"];
  const formattedScore = formatScore(score);
  const shortTitle = title ? title.split("—")[0].trim() : "";
  const ariaLabel = `${title ?? shortTitle}, ${formattedScore}, ${classification}`;

  if (variant === "callout") {
    return (
      <div
        data-testid="mini-hud-pill"
        role="dialog"
        aria-label={ariaLabel}
        className="mini-hud-pill relative flex min-w-[200px] max-w-[280px] flex-col gap-1 rounded-xl bg-surface p-2.5 text-text-primary shadow-md border border-border/80 select-none"
      >
        {/* Row 1: Max 2-line title */}
        {shortTitle && (
          <div className="font-semibold text-body text-text-primary line-clamp-2 leading-snug break-words">
            {shortTitle}
          </div>
        )}

        {/* Row 2: Nowrap score and tier badge */}
        <div className="flex items-center gap-2 whitespace-nowrap pt-0.5">
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={cn("h-2 w-2 shrink-0 rounded-full", palette.dotClass)}
              aria-hidden="true"
            />
            <span className="font-semibold text-caption tabular-nums text-text-primary">
              {formattedScore}
              <span className="text-caption text-text-tertiary font-normal">/100</span>
            </span>
          </div>

          <span className="text-text-tertiary text-caption leading-none">·</span>

          <span
            className={cn(
              "text-caption font-semibold px-2 py-0.5 rounded-full border shrink-0",
              palette.badge
            )}
          >
            {classification}
          </span>
        </div>

        {/* Downward pointer stem anchored above pin */}
        <div
          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 bg-surface border-r border-b border-border/80 pointer-events-none"
          aria-hidden="true"
        />
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      title={ariaLabel}
      className="custom-map-pin h-10 min-w-[40px] flex items-center justify-center gap-1.5 rounded-full bg-surface border border-border px-3 py-1 shadow-sm text-text-primary text-caption font-semibold cursor-pointer select-none transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", palette.dotClass)}
        aria-hidden="true"
      />
      <span className="tabular-nums">{formattedScore}</span>
    </div>
  );
}
