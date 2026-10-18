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

  if (variant === "callout") {
    return (
      <div
        data-testid="mini-hud-pill"
        className="mini-hud-pill relative flex items-center gap-2 rounded-full bg-surface px-3.5 py-1.5 text-text-primary shadow-sm border border-border cursor-pointer select-none whitespace-normal"
      >
        <span
          className={cn("h-2 w-2 shrink-0 rounded-full", palette.dotClass)}
          aria-hidden="true"
        />
        {shortTitle && (
          <span className="font-semibold text-caption text-text-primary leading-tight">
            {shortTitle}
          </span>
        )}
        <span className="text-text-tertiary text-caption leading-none">·</span>
        <span className="font-semibold text-caption tabular-nums text-text-primary">
          {formattedScore}
          <span className="text-caption text-text-tertiary font-normal">/100</span>
        </span>
        <span className="text-text-tertiary text-caption leading-none">·</span>
        <span className={cn("text-caption font-semibold px-2 py-0.5 rounded-full border", palette.badge)}>
          {classification}
        </span>
        {/* Downward pointer stem */}
        <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-2.5 w-2.5 rotate-45 bg-surface border-r border-b border-border pointer-events-none" />
      </div>
    );
  }

  return (
    <div className="custom-map-pin h-10 min-w-[40px] flex items-center justify-center gap-1.5 rounded-full bg-surface border border-border px-3 py-1 shadow-sm text-text-primary text-caption font-semibold cursor-pointer select-none">
      <span
        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", palette.dotClass)}
        aria-hidden="true"
      />
      <span className="tabular-nums">{formattedScore}</span>
    </div>
  );
}
