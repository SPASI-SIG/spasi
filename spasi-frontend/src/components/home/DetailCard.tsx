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
  const radiusKm = item.radius_meters / 1000;
  const areaKm2 = (Math.PI * radiusKm * radiusKm).toFixed(2).replace(".", ",");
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
      className="w-full flex flex-col gap-5 bg-transparent"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold text-slate-600">Skor Kelayakan</span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                palette.badge
              )}
            >
              <span className={cn("h-1.5 w-1.5 rounded-full", palette.dotClass)} aria-hidden="true" />
              {item.classification}
            </span>
          </div>

          <div className="mt-2 flex items-baseline leading-none">
            <span
              className={cn(
                "font-display text-[44px] font-bold leading-none tracking-tight tabular-nums",
                SCORE_ACCENT_COLOR[item.classification] ?? "text-accent"
              )}
            >
              <NumberTicker value={item.score} decimalPlaces={1} />
            </span>
            <span className="ml-1.5 font-display text-[15px] font-semibold leading-none text-slate-500">
              /100
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end text-right pt-0.5">
          <span className="text-[12px] font-medium text-slate-600">
            Peringkat {sectorDisplayName}
          </span>
          <div className="mt-1.5 font-display text-[24px] font-bold leading-none text-slate-900 tabular-nums">
            #{rankDisplay}
            <span className="ml-1 font-sans text-[12px] font-medium text-slate-600">
              / {sameSectorItems.length}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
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

        <div className="relative flex items-center justify-between text-[11px] font-mono text-slate-600 tabular-nums leading-none">
          <span>0</span>
          <span className="absolute left-[50%] -translate-x-1/2">50</span>
          <span className="absolute left-[80%] -translate-x-1/2">80</span>
          <span>100</span>
        </div>
      </div>

      <dl className="grid grid-cols-3 divide-x divide-slate-200 border-y border-slate-200/80 py-3 text-left">
        <div className="pr-3">
          <dt className="text-[11px] font-medium text-slate-600">Sektor</dt>
          <dd className="mt-0.5 text-[13px] font-semibold text-slate-900 truncate">
            {sectorCategory}
          </dd>
        </div>
        <div className="px-3">
          <dt className="text-[11px] font-medium text-slate-600">Buffer</dt>
          <dd className="mt-0.5 font-mono text-[12.5px] font-semibold text-slate-900 tabular-nums">
            {item.radius_meters.toLocaleString("id-ID")}m
            <span className="block text-[10.5px] font-normal text-slate-600">{areaKm2} km²</span>
          </dd>
        </div>
        <div className="pl-3">
          <dt className="text-[11px] font-medium text-slate-600">Tanggal</dt>
          <dd className="mt-0.5 text-[12.5px] font-semibold text-slate-900 tabular-nums">
            {analyzedDate}
          </dd>
        </div>
      </dl>

      <div className="flex items-start gap-2 text-[13px] text-slate-700 leading-relaxed">
        <MapPin className="h-4 w-4 text-accent shrink-0 mt-0.5" strokeWidth={1.75} aria-hidden="true" />
        <span>{formattedAddress}</span>
      </div>

      <div className="flex items-center justify-start gap-2.5 pt-1">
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
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:border-slate-400 hover:text-slate-900 active:scale-[0.97] transition-[color,background-color,border-color,transform] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <ExternalLink className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </a>
            </Tooltip.Trigger>
            <Tooltip.Portal>
              <Tooltip.Content
                side="top"
                sideOffset={6}
                className="z-50 rounded-full bg-slate-900 px-3 py-1.5 text-[12px] font-medium text-white shadow-hud select-none origin-[var(--radix-tooltip-content-transform-origin)]"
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
