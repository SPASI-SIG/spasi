"use client";

import type { RecentAnalysis } from "@/types/home";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { Chip } from "@/components/ui/chip";
import { ScoreBar } from "@/components/ui/score-bar";
import { Section } from "@/components/ui/section";
import { cn } from "@/lib/utils";

export interface ScoreBlockProps {
  item: RecentAnalysis | null;
  avgScore: number;
}

export function ScoreBlock({ item, avgScore }: ScoreBlockProps) {
  if (!item) return null;

  const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];
  const delta = item.score - avgScore;
  const deltaFormatted = `${delta >= 0 ? "+" : ""}${formatScore(delta)} dari rata-rata (${formatScore(avgScore)})`;

  const tierTextClass =
    item.classification === "Sangat Layak"
      ? "text-tier-success-text"
      : item.classification === "Layak"
      ? "text-tier-warning-text"
      : "text-tier-danger-text";

  return (
    <Section aria-label="Skor dan Benchmark" className="gap-3 border-b-0 pb-4">
      <h2 className="text-section-heading text-text-primary">Skor & Benchmark</h2>

      <div className={cn("p-5 rounded-inner border flex flex-col gap-3.5", palette.tintClass)}>
        {/* 72px Numeral + /100 with Baseline-Bound Tier Chip */}
        <div className="flex items-baseline justify-between gap-2 flex-wrap">
          <div className="flex items-baseline gap-2">
            <span className="text-kpi font-semibold tabular-nums text-text-primary leading-none">
              {formatScore(item.score)}
            </span>
            <span className="text-kpi-unit text-text-tertiary">/100</span>
          </div>

          <Chip variant="status" classification={item.classification} dot>
            {item.classification}
          </Chip>
        </div>

        {/* Delta 18/600 in Tier Text */}
        <p className={cn("text-delta-line font-semibold tabular-nums", tierTextClass)}>
          {deltaFormatted}
        </p>

        {/* 12px ScoreBar with single avg tick and 0/100 at 13px */}
        <div className="pt-1">
          <ScoreBar
            score={item.score}
            avg={avgScore}
            tier={item.classification}
            trackHeight="lg"
            showLabels
          />
        </div>
      </div>
    </Section>
  );
}
