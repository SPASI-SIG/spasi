import * as React from "react";
import type { FeasibilityClassification } from "@/types/spatial";
import { FEASIBILITY_PALETTE, classifyScore } from "@/lib/feasibility";
import { cn } from "@/lib/utils";

export interface ScoreBarProps {
  score: number;
  avg?: number;
  tier?: FeasibilityClassification;
  trackHeight?: "sm" | "md" | "lg" | string;
  showLabels?: boolean;
  showZones?: boolean;
  showMarker?: boolean;
  className?: string;
}

export function ScoreBar({
  score,
  avg,
  tier,
  trackHeight = "md",
  showLabels = false,
  showZones,
  showMarker,
  className,
}: ScoreBarProps) {
  const classification = tier ?? classifyScore(score);
  const palette = FEASIBILITY_PALETTE[classification] ?? FEASIBILITY_PALETTE["Layak"];

  const clampedScore = Math.min(100, Math.max(0, score));
  const heightClass =
    trackHeight === "sm"
      ? "h-1.5"
      : trackHeight === "lg"
      ? "h-3"
      : "h-2.5";

  const renderZones = showZones ?? (trackHeight === "lg");
  const renderMarker = showMarker ?? (trackHeight === "lg");

  let tickAlignment = "-translate-x-1/2 text-center";
  if (avg !== undefined) {
    if (avg < 12) tickAlignment = "translate-x-0 text-left";
    else if (avg > 88) tickAlignment = "-translate-x-full text-right";
  }

  return (
    <div className={cn("w-full space-y-1.5", className)}>
      <div className="relative flex items-center w-full">
        {/* Track */}
        <div className={cn("relative w-full rounded-full bg-border overflow-hidden", heightClass)}>
          {/* Tier zones (~14% opacity canonical thresholds 50 and 80) */}
          {renderZones && (
            <div className="absolute inset-0 flex h-full w-full pointer-events-none" aria-hidden="true">
              <div className="w-[50%] h-full bg-tier-danger-dot/[0.14]" />
              <div className="w-[30%] h-full bg-tier-warning-dot/[0.14]" />
              <div className="w-[20%] h-full bg-tier-success-dot/[0.14]" />
            </div>
          )}

          {/* Progress fill using single --pct inline style */}
          <div
            className={cn("h-full rounded-full transition-[width] duration-data ease-panel", palette.barClass, "w-[var(--pct)]")}
            style={{ "--pct": `${clampedScore}%` } as React.CSSProperties}
          />

          {/* Average tick line */}
          {avg !== undefined && (
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-text-primary/70 left-[var(--pct)] pointer-events-none"
              style={{ "--pct": `${Math.min(100, Math.max(0, avg))}%` } as React.CSSProperties}
              title={`Rata-rata: ${avg.toFixed(1)}`}
            />
          )}
        </div>

        {/* 16px Marker with 2px white ring */}
        {renderMarker && (
          <div
            className={cn(
              "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full ring-2 ring-white shadow-xs pointer-events-none left-[var(--pct)] transition-[left] duration-data ease-panel",
              palette.dotClass
            )}
            style={{ "--pct": `${clampedScore}%` } as React.CSSProperties}
            aria-hidden="true"
          />
        )}
      </div>

      {/* Labels */}
      {showLabels && (
        <div className="relative flex items-center justify-between text-[13px] leading-tight text-text-tertiary tabular-nums font-medium pt-0.5">
          <span>0</span>

          {avg !== undefined && (
            <span
              className={cn("absolute top-0.5 left-[var(--pct)] text-text-secondary whitespace-nowrap", tickAlignment)}
              style={{ "--pct": `${Math.min(100, Math.max(0, avg))}%` } as React.CSSProperties}
            >
              Rata-rata {avg.toFixed(1)}
            </span>
          )}

          <span>100</span>
        </div>
      )}
    </div>
  );
}
