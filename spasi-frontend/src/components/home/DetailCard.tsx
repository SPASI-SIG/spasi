"use client";

import * as React from "react";
import { ExternalLink } from "lucide-react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { motion, useReducedMotion } from "framer-motion";
import type { HubOverview, RecentAnalysis } from "@/types/home";
import type { BusinessType, FeasibilityClassification } from "@/types/spatial";
import { NumberTicker } from "@/components/magicui/NumberTicker";
import { cn, formatBalancedText } from "@/lib/utils";
import { PillButton } from "./PillButton";

export interface DetailCardProps {
  item: RecentAnalysis | null;
  overview?: HubOverview | null;
  onOpenAnalysis?: () => void;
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

const SCORE_ACCENT_COLOR: Record<FeasibilityClassification, string> = {
  "Sangat Layak": "text-emerald-600",
  "Layak": "text-amber-600",
  "Kurang Layak": "text-rose-600",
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

export function DetailCard({ item, overview, onOpenAnalysis }: DetailCardProps) {
  const shouldReduceMotion = useReducedMotion();
  const animatedScore = useCountUp(item?.score ?? 0, 600);

  const { sameSectorItems, rankDisplay } = React.useMemo(() => {
    if (!item) {
      return { sameSectorItems: [], rankDisplay: 1 };
    }
    const items = overview?.recent_analyses
      ? overview.recent_analyses
          .filter((a) => a.business_type === item.business_type)
          .sort((a, b) => b.score - a.score)
      : [item];
    const rank = items.findIndex((a) => a.analysis_id === item.analysis_id);
    return { sameSectorItems: items, rankDisplay: rank !== -1 ? rank + 1 : 1 };
  }, [overview?.recent_analyses, item]);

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

  const [lat, lng] = item.coordinates;
  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;

  const formattedAddress = formatBalancedText(item.address);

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
      <div className="flex flex-col gap-2.5 pb-8 border-b border-slate-100 text-[14px]">
        <div className="flex items-start gap-2">
          <span className="font-semibold text-slate-500 shrink-0">Kategori:</span>
          <span className="font-medium text-slate-900">{sectorCategory}</span>
        </div>
        <div className="flex items-start gap-2">
          <span className="font-semibold text-slate-500 shrink-0">Lokasi:</span>
          <span className="text-slate-700 leading-relaxed">{formattedAddress}</span>
        </div>
      </div>

      <div className="mt-8 flex flex-col">
        <h3 className="font-display text-[18px] font-bold text-slate-900 leading-tight">
          Skor
        </h3>

        <div className="mt-4 flex items-baseline leading-none">
          <span
            className={cn(
              "font-display text-[48px] font-bold leading-none tracking-tight tabular-nums",
              SCORE_ACCENT_COLOR[item.classification] ?? "text-blue-600"
            )}
          >
            <NumberTicker value={item.score} decimalPlaces={1} />
          </span>
          <span className="ml-2 font-display text-[16px] font-bold leading-none text-slate-400">
            /100
          </span>
        </div>

        <div className="mt-5 flex flex-col gap-2">
          <div className="relative h-2.5 w-full rounded-full bg-slate-100 overflow-hidden" aria-hidden="true">
            <div
              className="h-full rounded-full bg-slate-900 transition-[width] duration-data ease-panel"
              style={{ width: `${Math.min(100, Math.max(0, animatedScore))}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[12px] text-slate-400 tabular-nums leading-none">
            <span>0</span>
            <span>100</span>
          </div>
        </div>
      </div>

      <div className="mt-10 flex flex-col">
        <span className="text-[13px] text-slate-500">Peringkat sektor {sectorDisplayName}</span>
        <div className="mt-2 font-display text-[26px] font-bold leading-none text-slate-900 tabular-nums">
          #{rankDisplay}
          <span className="ml-2 font-sans text-[14px] font-medium text-slate-400">dari {sameSectorItems.length} lokasi</span>
        </div>
      </div>

      <div className="mt-12 flex items-center justify-start gap-3">
        <PillButton variant="primary" withArrow onClick={onOpenAnalysis} className="shrink-0">
          Buka di Ruang Analisis
        </PillButton>

        <Tooltip.Provider delayDuration={200}>
          <Tooltip.Root>
            <Tooltip.Trigger asChild>
              <a
                href={streetViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Buka Google Street View"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200/80 hover:text-slate-900 active:scale-[0.97] transition-[color,background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <ExternalLink className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
              </a>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="top"
                sideOffset={6}
                className="z-50 rounded-full bg-slate-900 px-3 py-1.5 text-[13px] font-medium text-white shadow-floating select-none origin-[var(--radix-tooltip-content-transform-origin)]"
              >
                Buka Google Street View
                <Tooltip.Arrow className="fill-slate-900" />
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        </Tooltip.Provider>
      </div>
    </motion.section>
  );
}
