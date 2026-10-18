"use client";

import type { HubOverview, RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { formatBalancedText, cn } from "@/lib/utils";

export interface SectorDistributionProps {
  selectedAnalysis: RecentAnalysis | null;
  overview: HubOverview | null;
}

const SECTOR_NAMES: Record<BusinessType, string> = {
  fnb: "Kuliner",
  retail: "Ritel",
  services: "Jasa",
};

export function SectorDistribution({
  selectedAnalysis,
  overview,
}: SectorDistributionProps) {
  if (!selectedAnalysis || !overview) return null;

  const sectorType = selectedAnalysis.business_type;
  const sectorDisplayName = SECTOR_NAMES[sectorType] ?? sectorType;

  const sameSectorItems = overview.recent_analyses
    .filter((a) => a.business_type === sectorType)
    .sort((a, b) => b.score - a.score);

  const sectorRank = sameSectorItems.findIndex(
    (a) => a.analysis_id === selectedAnalysis.analysis_id
  );
  const rankDisplay = sectorRank !== -1 ? sectorRank + 1 : 1;

  const sectorDist = overview.kpi.sector_distribution[sectorType] ?? {
    count: sameSectorItems.length,
    avg_score: selectedAnalysis.score,
  };
  const sectorAvg = sectorDist.avg_score;
  const clampedAvg = Math.min(100, Math.max(0, sectorAvg));

  return (
    <article
      aria-label="Distribusi Sektor"
      className="mx-6 rounded-inner bg-surface border border-border/80 p-4 shadow-xs flex flex-col gap-3.5"
    >
      <div className="flex flex-col gap-1">
        <h3 className="text-section-heading text-text-primary">Distribusi Sektor</h3>
        <p className="text-body text-text-secondary">
          Peringkat sektor {sectorDisplayName}
        </p>
      </div>

      {/* Headline Stat: 36px font-semibold */}
      <div className="text-stat-numeral font-semibold tabular-nums text-text-primary leading-tight">
        #{rankDisplay}{" "}
        <span className="text-delta-line font-normal text-text-secondary">
          dari {sameSectorItems.length} lokasi
        </span>
      </div>

      {/* Sector Locations Comparison with ONE continuous vertical average line */}
      <div
        className="relative w-full pt-1"
        style={{ "--pct": `${clampedAvg}%` } as React.CSSProperties}
      >
        {/* Top Single Continuous Average Label */}
        <div className="relative h-5 w-full text-caption text-text-secondary mb-1">
          <span
            className="absolute top-0 right-0 font-medium tabular-nums text-[13px] text-text-secondary"
          >
            Rata-rata sektor {formatScore(sectorAvg)}
          </span>
        </div>

        {/* ONE Continuous Vertical Average Line across all rows */}
        <div
          className="absolute top-6 bottom-1 w-0.5 bg-text-primary/35 left-[var(--pct)] -translate-x-1/2 pointer-events-none z-10"
          aria-hidden="true"
        />

        {/* Rows sorted by score with 6px rounded tier bars */}
        <div className="flex flex-col gap-1.5">
          {sameSectorItems.map((item) => {
            const isCurrent = item.analysis_id === selectedAnalysis.analysis_id;
            const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];

            return (
              <div
                key={item.analysis_id}
                className={cn(
                  "flex flex-col gap-1.5 p-2 rounded-inner transition-colors duration-ui",
                  isCurrent ? "bg-accent-soft" : "bg-transparent"
                )}
              >
                <div className="flex items-center justify-between text-label">
                  <span
                    className={cn(
                      "break-words truncate",
                      isCurrent
                        ? "font-semibold text-text-primary"
                        : "text-text-secondary font-medium"
                    )}
                  >
                    {formatBalancedText(item.title.split("—")[0].trim())}
                  </span>
                  <span
                    className={cn(
                      "tabular-nums shrink-0 ml-2",
                      isCurrent ? "font-semibold text-text-primary" : "font-medium text-text-secondary"
                    )}
                  >
                    {formatScore(item.score)}
                  </span>
                </div>

                {/* 6px rounded tier bar with solid tier fill */}
                <div className="relative h-1.5 w-full rounded-full bg-border/60 overflow-hidden" aria-hidden="true">
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width] duration-data ease-panel",
                      palette.barClass,
                      "w-[var(--pct)]"
                    )}
                    style={{ "--pct": `${item.score}%` } as React.CSSProperties}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </article>
  );
}
