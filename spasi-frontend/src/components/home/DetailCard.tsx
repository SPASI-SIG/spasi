"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, TrendingDown, TrendingUp } from "lucide-react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { motion, useReducedMotion } from "framer-motion";
import type { HubOverview, RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { formatBalancedText, cn } from "@/lib/utils";

export interface DetailCardProps {
  item: RecentAnalysis | null;
  avgScore: number;
  overview?: HubOverview | null;
}

const SECTOR_LABELS: Record<BusinessType, string> = {
  fnb: "Kuliner (FnB)",
  retail: "Ritel",
  services: "Jasa",
};

const SECTOR_NAMES: Record<BusinessType, string> = {
  fnb: "Kuliner",
  retail: "Ritel",
  services: "Jasa",
};

function useCountUp(target: number, duration = 600): number {
  const shouldReduceMotion = useReducedMotion();
  const [current, setCurrent] = React.useState(shouldReduceMotion ? target : 0);
  const prevTargetRef = React.useRef(shouldReduceMotion ? target : 0);

  React.useEffect(() => {
    if (shouldReduceMotion) {
      setCurrent(target);
      prevTargetRef.current = target;
      return;
    }

    const startVal = prevTargetRef.current;
    const endVal = target;
    const startTime = performance.now();
    let animationFrameId: number;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const ease = 1 - Math.pow(1 - progress, 3);
      const val = startVal + (endVal - startVal) * ease;
      setCurrent(val);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(tick);
      } else {
        prevTargetRef.current = target;
      }
    };

    animationFrameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrameId);
  }, [target, duration, shouldReduceMotion]);

  return current;
}

export function DetailCard({ item, avgScore, overview }: DetailCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const animatedScore = useCountUp(item?.score ?? 0, 600);

  if (!item) {
    return (
      <section
        aria-label="Detail lokasi terpilih"
        className="flex flex-col items-center justify-center py-8 text-text-secondary bg-transparent"
      >
        <p className="text-[14px] font-normal leading-[1.5]">Pilih lokasi untuk melihat detail.</p>
      </section>
    );
  }

  const sectorCategory = SECTOR_LABELS[item.business_type] ?? item.business_type;
  const sectorDisplayName = SECTOR_NAMES[item.business_type] ?? item.business_type;

  const delta = item.score - avgScore;
  const isPositive = delta >= 0;
  const TrendIcon = isPositive ? TrendingUp : TrendingDown;
  const deltaSign = isPositive ? "+" : "";
  const deltaFormatted = `${deltaSign}${formatScore(delta)}`;

  const [lat, lng] = item.coordinates;
  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;

  // Non-breaking space formatting for Jl. and Km.
  const formattedAddress = item.address
    .replace(/Jl\.\s+/g, "Jl.\u00A0")
    .replace(/Km\.\s+/g, "Km.\u00A0");

  const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];

  // Tier styling for score card (tier tint + 1px tier border at ~25% opacity; no shadow)
  const scoreCardTierStyle =
    item.classification === "Sangat Layak"
      ? "bg-tier-success-subtle border-tier-success-dot/25"
      : item.classification === "Layak"
      ? "bg-tier-warning-subtle border-tier-warning-dot/25"
      : "bg-tier-danger-subtle border-tier-danger-dot/25";

  // Sector calculations
  const sameSectorItems = overview?.recent_analyses
    ? overview.recent_analyses
        .filter((a) => a.business_type === item.business_type)
        .sort((a, b) => b.score - a.score)
    : [item];

  const sectorRank = sameSectorItems.findIndex((a) => a.analysis_id === item.analysis_id);
  const rankDisplay = sectorRank !== -1 ? sectorRank + 1 : 1;

  const sectorDist = overview?.kpi?.sector_distribution?.[item.business_type] ?? {
    count: sameSectorItems.length,
    avg_score: item.score,
  };
  const sectorAvg = sectorDist.avg_score;

  // Clamped position for average tick label (prevent overlapping 0 or 100)
  const clampedAvg = Math.min(100, Math.max(0, avgScore));
  const avgLabelPosition = Math.min(76, Math.max(24, clampedAvg));

  return (
    <motion.section
      key={item.analysis_id}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{
        duration: shouldReduceMotion ? 0.05 : 0.15,
        ease: [0.2, 0.8, 0.2, 1],
      }}
      aria-label={`Detail lokasi: ${item.title}`}
      className="w-full flex flex-col bg-transparent"
    >
      {/* 9. Subject Section */}
      <div className="flex flex-col">
        {/* Title 22/600 (balanced, one line if it fits) */}
        <h2 className="text-[22px] font-semibold text-text-primary [text-wrap:balance] break-words leading-snug">
          {formatBalancedText(item.title)}
        </h2>

        {/* 8px gap -> Category line 14 secondary (plain text, no pill) */}
        <p className="text-[14px] font-normal text-text-secondary mt-2 leading-none">
          {sectorCategory}
        </p>

        {/* 4px gap -> Address 16 secondary (wrapping with non-breaking space after Jl. and Km., no icon) */}
        <p className="text-[16px] font-normal text-text-secondary leading-[1.5] break-words mt-1">
          {formattedAddress}
        </p>
      </div>

      {/* 10. Score Card (24px below subject; p-6; rounded-[16px]; tier tint + 1px tier border at ~25% opacity; no shadow) */}
      <div className={cn("mt-6 p-6 rounded-[16px] border flex flex-col", scoreCardTierStyle)}>
        {/* Header row, baseline-aligned */}
        <div className="flex items-baseline justify-between">
          <span className="text-[14px] font-medium text-text-secondary leading-none">
            Skor & Benchmark
          </span>

          <div className="flex items-center gap-2">
            <span
              className={cn("h-2 w-2 rounded-full shrink-0", palette.dotClass)}
              aria-hidden="true"
            />
            <span className="text-[16px] font-semibold text-text-primary leading-none">
              {item.classification}
            </span>
          </div>
        </div>

        {/* 16px gap -> Numeral 64/600 with /100 22/400 secondary on same baseline */}
        <div className="mt-4 flex items-baseline leading-none">
          <span className="text-[64px] font-semibold text-text-primary leading-none tracking-tight tabular-nums">
            {formatScore(animatedScore)}
          </span>
          <span className="text-[22px] font-normal text-text-secondary leading-none ml-1">
            /100
          </span>
        </div>

        {/* 8px gap -> Delta line 16 */}
        <div className="mt-2 flex items-center gap-1.5 text-[16px] leading-none whitespace-nowrap">
          <TrendIcon className={cn("h-4 w-4 shrink-0", palette.dotClass.replace("bg-", "text-"))} aria-hidden="true" />
          <span className="font-semibold text-text-primary tabular-nums">
            {deltaFormatted}
          </span>
          <span className="font-normal text-text-secondary">
            {" "}dari rata-rata portofolio
          </span>
        </div>

        {/* 20px gap -> 10px track, solid tier fill, one average tick, labels 14 */}
        <div className="mt-5 flex flex-col space-y-2">
          {/* 10px track */}
          <div className="relative h-2.5 w-full rounded-full bg-border/80 overflow-hidden" aria-hidden="true">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-data ease-panel",
                palette.barClass
              )}
              style={{ width: `${Math.min(100, Math.max(0, animatedScore))}%` }}
            />
            {/* Average tick */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-text-primary/70 pointer-events-none"
              style={{ left: `${clampedAvg}%` }}
            />
          </div>

          {/* Labels row 14px */}
          <div className="relative flex items-center justify-between text-[14px] font-normal text-text-secondary tabular-nums leading-none pt-0.5">
            <span>0</span>

            <span
              className="absolute top-0.5 -translate-x-1/2 whitespace-nowrap text-text-secondary"
              style={{ left: `${avgLabelPosition}%` }}
            >
              Rata-rata {formatScore(avgScore)}
            </span>

            <span>100</span>
          </div>
        </div>
      </div>

      {/* 11. Sector rows (24px below score card, no card, no bar) */}
      <div className="mt-6 flex flex-col">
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

      {/* 12. Actions (24px below sector rows) */}
      <div className="mt-6 flex items-center gap-3">
        <Link
          href={`/workspace/analysis?analysis_id=${encodeURIComponent(item.analysis_id)}`}
          className="group flex-1 inline-flex items-center justify-center h-12 rounded-[12px] bg-shell px-4 text-[16px] font-semibold text-white shadow-xs hover:bg-shell/90 active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-shell focus-visible:ring-offset-2"
        >
          <span>Buka di Ruang Analisis</span>
          <ArrowRight
            className="h-4 w-4 ml-2 text-white transition-transform duration-150 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>

        <Tooltip.Provider delayDuration={200}>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <a
                href={streetViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Buka Google Street View"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-accent-soft active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <ExternalLink className="h-5 w-5" aria-hidden="true" />
              </a>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="top"
                sideOffset={6}
                className="z-50 rounded-[12px] bg-shell px-3 py-1.5 text-[14px] font-medium text-white shadow-floating select-none"
              >
                Buka Google Street View
                <Tooltip.Arrow className="fill-shell" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        </Tooltip.Provider>
      </div>
    </motion.section>
  );
}
