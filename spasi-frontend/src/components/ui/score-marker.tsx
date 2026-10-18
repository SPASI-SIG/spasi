import * as React from "react";
import type { FeasibilityClassification } from "@/types/spatial";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { formatBalancedText, cn } from "@/lib/utils";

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
      <div className="flex flex-col items-center select-none pointer-events-none">
        {/* Callout box anchored above */}
        <div
          data-testid="mini-hud-pill"
          aria-label={ariaLabel}
          className="mini-hud-pill pointer-events-auto relative flex min-w-[200px] max-w-[280px] flex-col gap-1 rounded-xl bg-surface p-2.5 text-text-primary shadow-floating border border-border/80"
        >
          {/* Row 1: Max 2-line title */}
          {shortTitle && (
            <div className="font-semibold text-body text-text-primary line-clamp-2 leading-snug break-words [text-wrap:balance]">
              {formatBalancedText(shortTitle)}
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

          {/* Downward pointer stem */}
          <div
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 bg-surface border-r border-b border-border/80 pointer-events-none"
            aria-hidden="true"
          />
        </div>

        {/* Stem gap & 10px center dot with 2px white ring + 1 pulse ring */}
        <div className="relative mt-2.5 flex h-3 w-3 items-center justify-center">
          {/* 1 pulse ring on selection (900ms, not looping) */}
          <span
            className={cn("absolute h-2.5 w-2.5 rounded-full animate-marker-pulse", palette.dotClass)}
            aria-hidden="true"
          />
          {/* 10px tier center dot with 2px white ring */}
          <span
            className={cn(
              "relative h-2.5 w-2.5 rounded-full ring-2 ring-white shadow-xs",
              palette.dotClass
            )}
            aria-hidden="true"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      tabIndex={0}
      role="button"
      aria-label={ariaLabel}
      title={ariaLabel}
      className="group relative custom-map-pin h-10 min-w-[40px] flex items-center justify-center gap-1.5 rounded-full bg-surface border border-border px-3 py-1 shadow-sm text-text-primary text-[13px] font-semibold cursor-pointer select-none transition-transform duration-ui ease-panel hover:scale-[1.06] focus-visible:scale-[1.06] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", palette.dotClass)}
        aria-hidden="true"
      />
      <span className="tabular-nums">{formattedScore}</span>

      {/* Name Tooltip on hover/focus (text >= 13px) */}
      {shortTitle && (
        <div
          className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 z-30 whitespace-nowrap rounded-lg bg-shell px-2.5 py-1 text-[13px] font-medium text-white shadow-floating"
          aria-hidden="true"
        >
          {formatBalancedText(shortTitle)}
        </div>
      )}
    </div>
  );
}
