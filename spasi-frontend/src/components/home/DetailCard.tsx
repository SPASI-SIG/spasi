"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, MapPin, TrendingDown, TrendingUp } from "lucide-react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { motion, useReducedMotion } from "framer-motion";
import type { RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { formatBalancedText, cn } from "@/lib/utils";
import { Chip } from "@/components/ui/chip";
import { ScoreBar } from "@/components/ui/score-bar";
import { Button } from "@/components/ui/button";

export interface DetailCardProps {
  item: RecentAnalysis | null;
  avgScore: number;
}

const SECTOR_LABELS: Record<BusinessType, string> = {
  fnb: "Kuliner (FnB)",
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

export function DetailCard({ item, avgScore }: DetailCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const animatedScore = useCountUp(item?.score ?? 0, 600);

  if (!item) {
    return (
      <section
        aria-label="Detail lokasi terpilih"
        className="mx-6 rounded-inner bg-surface border border-border/80 p-4 shadow-xs flex flex-col items-center justify-center py-8 text-text-secondary"
      >
        <MapPin className="h-6 w-6 stroke-[1.5] text-text-tertiary" />
        <p className="text-label font-medium mt-2">Pilih lokasi untuk melihat detail.</p>
      </section>
    );
  }

  const sectorLabel = SECTOR_LABELS[item.business_type] ?? item.business_type;
  const delta = item.score - avgScore;
  const isPositive = delta >= 0;
  const TrendIcon = isPositive ? TrendingUp : TrendingDown;
  const deltaFormatted = `${isPositive ? "+" : ""}${formatScore(delta)} dari rata-rata (${formatScore(avgScore)})`;

  const tierTextClass =
    item.classification === "Sangat Layak"
      ? "text-tier-success-text"
      : item.classification === "Layak"
      ? "text-tier-warning-text"
      : "text-tier-danger-text";

  const [lat, lng] = item.coordinates;
  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;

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
      className="mx-6 rounded-inner bg-surface border border-border/80 p-4 shadow-xs flex flex-col gap-4"
    >
      {/* Skor & Benchmark Section */}
      <section aria-label="Skor dan Benchmark" className="flex flex-col gap-4">
        {/* 1. Header row: 'Skor & Benchmark' left + Tier Chip right */}
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-section-heading text-text-primary">Skor &amp; Benchmark</h3>
          <Chip variant="status" classification={item.classification} dot>
            {item.classification}
          </Chip>
        </div>

        {/* 2. 72px Numeral + /100 */}
        <div className="flex items-baseline gap-2">
          <span className="text-kpi font-semibold tabular-nums text-text-primary leading-none">
            {formatScore(animatedScore)}
          </span>
          <span className="text-kpi-unit text-text-tertiary">/100</span>
        </div>

        {/* 3. Delta Line with trend arrow in tier text */}
        <div className={cn("flex items-center gap-1.5 text-delta-line font-semibold tabular-nums", tierTextClass)}>
          <TrendIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{deltaFormatted}</span>
        </div>

        {/* 4. 12px ScoreBar with tier zones, solid fill, 16px marker, 13px labels */}
        <div className="pt-0.5">
          <ScoreBar
            score={animatedScore}
            avg={avgScore}
            tier={item.classification}
            trackHeight="lg"
            showLabels
            showZones
            showMarker
          />
        </div>
      </section>

      {/* Inset Divider */}
      <div className="h-px w-full bg-border/60" aria-hidden="true" />

      {/* 5. Title: 22/600, balanced, non-breaking space */}
      <div className="flex flex-col gap-2">
        <h2 className="text-panel-title font-semibold text-text-primary [text-wrap:balance] break-words leading-tight">
          {formatBalancedText(item.title)}
        </h2>

        {/* 6. Category chip placed directly beneath title */}
        <div>
          <Chip variant="category">
            {sectorLabel}
          </Chip>
        </div>
      </div>

      {/* 7. Address: 14-15px, 2 lines max, balanced */}
      <div className="flex items-start gap-1.5 text-label text-text-secondary [text-wrap:balance] line-clamp-2">
        <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-text-tertiary" aria-hidden="true" />
        <span className="break-words leading-relaxed">{formatBalancedText(item.address)}</span>
      </div>

      {/* 8. Action Row: Shell-filled button (flex-1, 44px, arrow) + Outlined Google Street View icon button (44px) */}
      <div className="flex items-center gap-2 pt-1">
        <Button
          as={Link}
          href={`/workspace/analysis?analysis_id=${encodeURIComponent(item.analysis_id)}`}
          variant="shell"
          size="lg"
          className="flex-1 justify-center min-h-[44px] h-[44px] text-body-medium gap-2 group"
        >
          <span>Buka di Ruang Analisis</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
        </Button>

        <Tooltip.Provider delayDuration={200}>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <a
                href={streetViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Buka Google Street View"
                className="flex min-h-[44px] min-w-[44px] h-[44px] w-[44px] shrink-0 items-center justify-center rounded-inner border border-border bg-surface text-text-secondary shadow-xs hover:bg-accent-soft hover:text-text-primary active:scale-[0.98] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="top"
                sideOffset={6}
                className="z-50 rounded-lg bg-shell px-2.5 py-1 text-[13px] font-medium text-white shadow-floating select-none"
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
