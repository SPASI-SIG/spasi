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
  className?: string;
}

export function ScoreBar({
  score,
  avg,
  tier,
  trackHeight = "md",
  showLabels = false,
  className,
}: ScoreBarProps) {
  const classification = tier ?? classifyScore(score);
  const palette = FEASIBILITY_PALETTE[classification] ?? FEASIBILITY_PALETTE["Layak"];

  const clampedScore = Math.min(100, Math.max(0, score));
  const heightClass =
    trackHeight === "sm"
      ? "h-2"
      : trackHeight === "lg"
      ? "h-3"
      : "h-2.5";

  let tickAlignment = "-translate-x-1/2 text-center";
  if (avg !== undefined) {
    if (avg < 12) tickAlignment = "translate-x-0 text-left";
    else if (avg > 88) tickAlignment = "-translate-x-full text-right";
  }

  return (
    <div className={cn("w-full space-y-1.5", className)}>
      <div className={cn("relative w-full rounded-full bg-border overflow-hidden", heightClass)}>
        {/* Progress fill using single --pct inline style */}
        <div
          className={cn("h-full rounded-full transition-[width] duration-300", palette.barClass, "w-[var(--pct)]")}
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

      {/* Labels */}
      {(showLabels || avg !== undefined) && (
        <div className="relative flex items-center justify-between text-caption text-text-tertiary tabular-nums font-medium pt-0.5">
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
