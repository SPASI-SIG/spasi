"use client";

import type { HubOverview, RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { formatScore } from "@/lib/feasibility";
import { ScoreBar } from "@/components/ui/score-bar";
import { Section } from "@/components/ui/section";
import { cn } from "@/lib/utils";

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

  return (
    <Section aria-label="Distribusi Sektor" className="gap-3.5">
      <div className="flex flex-col gap-1">
        <h2 className="text-section-heading text-text-primary">Distribusi Sektor</h2>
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

      {/* Sector Locations Comparison with single shared legend */}
      <div className="flex flex-col gap-2 pt-1">
        <div className="flex items-center justify-between text-caption text-text-tertiary">
          <span>Lokasi Sektor</span>
          <span className="font-medium text-text-secondary tabular-nums">
            Rata-rata sektor {formatScore(sectorAvg)}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          {sameSectorItems.map((item) => {
            const isCurrent = item.analysis_id === selectedAnalysis.analysis_id;
            return (
              <div
                key={item.analysis_id}
                className={cn(
                  "space-y-1 p-2 rounded-inner transition-colors",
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
                    {item.title.split("—")[0].trim()}
                  </span>
                  <span className="font-medium tabular-nums text-text-primary shrink-0 ml-2">
                    {formatScore(item.score)}
                  </span>
                </div>
                <ScoreBar
                  score={item.score}
                  avg={sectorAvg}
                  tier={item.classification}
                  trackHeight="sm"
                />
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
