import { Scissors, ShoppingBag, Utensils } from "lucide-react";
import type { BusinessType, FeasibilityClassification } from "@/types/spatial";
import { FEASIBILITY_PALETTE, formatScore } from "@/lib/feasibility";
import { formatBalancedText, cn } from "@/lib/utils";

export interface ScoreMarkerProps {
  score: number;
  classification: FeasibilityClassification;
  title?: string;
  businessType?: BusinessType;
  variant?: "compact" | "callout";
}

function SectorIcon({ type, className }: { type?: BusinessType; className?: string }) {
  if (type === "fnb") {
    return <Utensils className={className} strokeWidth={1.75} aria-hidden="true" />;
  }
  if (type === "retail") {
    return <ShoppingBag className={className} strokeWidth={1.75} aria-hidden="true" />;
  }
  if (type === "services") {
    return <Scissors className={className} strokeWidth={1.75} aria-hidden="true" />;
  }
  return null;
}

const SECTOR_TAG: Record<BusinessType, string> = {
  fnb: "Kuliner",
  retail: "Ritel",
  services: "Jasa",
};

export function ScoreMarker({
  score,
  classification,
  title,
  businessType,
  variant = "compact",
}: ScoreMarkerProps) {
  const palette = FEASIBILITY_PALETTE[classification] ?? FEASIBILITY_PALETTE["Layak"];
  const formattedScore = formatScore(score);
  const shortTitle = title ? title.split("—")[0].trim() : "";
  const ariaLabel = `${title ?? shortTitle}, ${formattedScore}, ${classification}`;

  if (variant === "callout") {
    return (
      <div className="flex flex-col items-center select-none pointer-events-none">
        <div
          data-testid="mini-hud-pill"
          aria-label={ariaLabel}
          className="mini-hud-pill pointer-events-auto relative flex min-w-[240px] max-w-[300px] flex-col gap-2 rounded-2xl bg-white p-3.5 text-slate-900 border-2 border-slate-900 shadow-[0_0_0_2px_rgba(255,255,255,0.94),0_12px_28px_rgba(2,6,23,0.45)]"
        >
          <div className="flex items-start justify-between gap-2">
            {shortTitle && (
              <div className="font-display font-bold text-type-body text-slate-900 line-clamp-2 break-words [text-wrap:balance]">
                {formatBalancedText(shortTitle)}
              </div>
            )}
            {businessType && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-slate-100 px-2 py-0.5 text-type-label font-semibold text-slate-700">
                <SectorIcon type={businessType} className="h-4 w-4 text-slate-600" />
                <span>{SECTOR_TAG[businessType]}</span>
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 whitespace-nowrap pt-1 border-t border-slate-100">
            <span className="font-display font-bold text-type-body tabular-nums text-slate-900">
              {formattedScore}
              <span className="text-type-label font-sans text-slate-600 font-medium">/100</span>
            </span>

            <span
              className={cn(
                "text-type-label font-semibold px-2.5 py-0.5 rounded-full border shrink-0",
                palette.badge
              )}
            >
              {classification}
            </span>
          </div>

          <div
            className="absolute -bottom-[7px] left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 bg-white border-r-2 border-b-2 border-slate-900 pointer-events-none"
            aria-hidden="true"
          />
        </div>

        <div className="relative mt-2.5 flex h-5 w-5 items-center justify-center">
          <span
            className={cn("absolute h-4 w-4 rounded-full animate-marker-pulse", palette.dotClass)}
            aria-hidden="true"
          />
          <span
            className={cn(
              "relative h-4 w-4 rounded-full border-[2.5px] border-white shadow-[0_0_0_2px_rgba(2,6,23,0.9),0_4px_12px_rgba(2,6,23,0.5)]",
              palette.dotClass
            )}
            aria-hidden="true"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-label={ariaLabel}
      title={ariaLabel}
      className="group relative custom-map-pin map-marker-hover h-10 min-w-[82px] flex items-center justify-center gap-1.5 rounded-full bg-slate-950 border-2 border-white px-3.5 py-1.5 shadow-[0_0_0_1.5px_rgba(2,6,23,0.85),0_6px_18px_rgba(2,6,23,0.48)] text-white text-type-label font-bold cursor-pointer select-none transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
    >
      <span
        className={cn("h-2.5 w-2.5 shrink-0 rounded-full ring-[1.5px] ring-white/95", palette.dotClass)}
        aria-hidden="true"
      />
      <span className="tabular-nums">{formattedScore}</span>
      {businessType && <SectorIcon type={businessType} className="h-4 w-4 shrink-0 text-slate-200" />}

      {shortTitle && (
        <div
          className="pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 z-30 whitespace-nowrap rounded-lg bg-slate-950 border border-white/80 px-2.5 py-1 text-type-label font-semibold text-white shadow-[0_6px_16px_rgba(2,6,23,0.45)]"
          aria-hidden="true"
        >
          {formatBalancedText(shortTitle)}
        </div>
      )}
    </div>
  );
}
