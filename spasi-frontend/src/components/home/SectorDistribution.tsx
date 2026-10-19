"use client";

import type { HubOverview, RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { formatScore } from "@/lib/feasibility";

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
    <div className="flex flex-col">
      <div className="min-h-[48px] flex items-center justify-between border-b border-border/40 py-2">
        <span className="text-[16px] font-normal text-text-secondary">
          Peringkat sektor {sectorDisplayName}
        </span>
        <span className="text-[18px] font-semibold text-text-primary tabular-nums">
          #{rankDisplay} dari {sameSectorItems.length}
        </span>
      </div>

      <div className="min-h-[48px] flex items-center justify-between py-2">
        <span className="text-[16px] font-normal text-text-secondary">
          Rata-rata sektor
        </span>
        <span className="text-[18px] font-semibold text-text-primary tabular-nums">
          {formatScore(sectorAvg)}
        </span>
      </div>
    </div>
  );
}
