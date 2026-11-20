"use client";

import * as React from "react";
import { ExternalLink, MapPin } from "lucide-react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { motion, useReducedMotion } from "framer-motion";
import type { HubOverview, RecentAnalysis } from "@/types/home";
import type { BusinessType, FeasibilityClassification } from "@/types/spatial";
import { FEASIBILITY_PALETTE } from "@/lib/feasibility";
import { NumberTicker } from "@/components/magicui/NumberTicker";
import { cn, formatBalancedText } from "@/lib/utils";
import { PillButton } from "./PillButton";

export interface DetailCardProps {
  item: RecentAnalysis | null;
  overview?: HubOverview | null;
  onOpenAnalysis?: () => void;
}

const SECTOR_LABELS: Record<BusinessType, string> = {
  fnb: "Kuliner (F&B)",
  retail: "Ritel",
  services: "Jasa",
};

const SECTOR_NAMES: Record<BusinessType, string> = {
  fnb: "Kuliner",
  retail: "Ritel",
  services: "Jasa",
};

const SCORE_ACCENT_COLOR: Record<FeasibilityClassification, string> = {
  "Sangat Layak": "text-tier-success-text",
  Layak: "text-tier-warning-text",
  "Kurang Layak": "text-tier-danger-text",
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
  const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];

  const [lat, lng] = item.coordinates;
  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
  const bufferLabel =
    item.radius_meters >= 1000
      ? `${(item.radius_meters / 1000).toFixed(1).replace(".", ",")} km`
      : `${item.radius_meters.toLocaleString("id-ID")} m`;
  const analyzedDate = new Date(item.created_at).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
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
      className="w-full flex flex-col gap-[22px] bg-transparent"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col">
          <div className="flex items-baseline leading-none">
            <span
              className={cn(
                "font-display text-[48px] font-bold leading-none tracking-[-0.02em] tabular-nums",
                SCORE_ACCENT_COLOR[item.classification] ?? "text-accent"
              )}
            >
              <NumberTicker value={item.score} decimalPlaces={1} />
            </span>
            <span className="ml-1.5 font-display text-[16px] font-semibold leading-none text-slate-400">
              /100
            </span>
          </div>

          <span
            className={cn(
              "mt-2.5 inline-flex items-center gap-2 text-[14px] font-semibold",
              SCORE_ACCENT_COLOR[item.classification] ?? "text-slate-800"
            )}
          >
            <span className={cn("h-2 w-2 rounded-full", palette.dotClass)} aria-hidden="true" />
            {item.classification}
          </span>
        </div>

        <div className="flex flex-col items-end text-right pt-1">
          <span className="text-[13px] font-normal text-slate-500">
            Peringkat {sectorDisplayName}
          </span>
          <div className="mt-1 font-display text-[26px] font-bold leading-none text-slate-900 tabular-nums">
            #{rankDisplay}
            <span className="ml-1 font-sans text-[14px] font-medium text-slate-500">
              / {sameSectorItems.length}
            </span>
          </div>
        </div>
      </div>

      <div
        className="relative h-2.5 w-full rounded-full bg-slate-100 overflow-hidden"
        role="progressbar"
        aria-label="Skor kelayakan lokasi"
        aria-valuenow={Math.round(item.score)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-data ease-panel",
            palette.barClass
          )}
          style={{ width: `${Math.min(100, Math.max(0, animatedScore))}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute top-0 bottom-0 left-[50%] w-px bg-white/90"
        />
        <span
          aria-hidden="true"
          className="absolute top-0 bottom-0 left-[80%] w-px bg-white/90"
        />
      </div>

      <dl className="grid grid-cols-3 gap-4 py-1 text-left">
        <div>
          <dt className="text-[13px] font-normal text-slate-500">Sektor</dt>
          <dd className="mt-1 text-[15px] font-semibold text-slate-900 truncate">
            {sectorCategory}
          </dd>
        </div>
        <div>
          <dt className="text-[13px] font-normal text-slate-500">Buffer</dt>
          <dd className="mt-1 text-[15px] font-semibold text-slate-900 tabular-nums">
            {bufferLabel}
          </dd>
        </div>
        <div>
          <dt className="text-[13px] font-normal text-slate-500">Tanggal</dt>
          <dd className="mt-1 text-[15px] font-semibold text-slate-900 tabular-nums">
            {analyzedDate}
          </dd>
        </div>
      </dl>

      <div className="flex items-start gap-2.5 text-[14px] text-slate-700 leading-[1.6]">
        <MapPin className="h-[18px] w-[18px] text-accent shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
        <span>{formattedAddress}</span>
      </div>

      <div className="flex items-center justify-start gap-3 pt-1">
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
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200/80 hover:text-slate-900 active:scale-[0.97] transition-[color,background-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="top"
                sideOffset={6}
                className="z-50 rounded-full bg-slate-900 px-3 py-1.5 text-[12.5px] font-medium text-white shadow-hud select-none origin-[var(--radix-tooltip-content-transform-origin)]"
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
