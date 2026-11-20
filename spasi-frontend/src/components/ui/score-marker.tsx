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
    return <Utensils className={className} strokeWidth={2} aria-hidden="true" />;
  }
  if (type === "retail") {
    return <ShoppingBag className={className} strokeWidth={2} aria-hidden="true" />;
  }
  if (type === "services") {
    return <Scissors className={className} strokeWidth={2} aria-hidden="true" />;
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
          className="mini-hud-pill pointer-events-auto relative flex min-w-[224px] max-w-[280px] flex-col gap-2 rounded-2xl bg-white p-3 text-slate-900 shadow-[0_12px_30px_-4px_rgba(15,23,42,0.24)] border border-slate-300 ring-1 ring-slate-900/15"
        >
          <div className="flex items-start justify-between gap-2">
            {shortTitle && (
              <div className="font-display font-bold text-[13px] tracking-tight text-slate-900 line-clamp-2 leading-snug break-words [text-wrap:balance]">
                {formatBalancedText(shortTitle)}
              </div>
            )}
            {businessType && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-100 border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                <SectorIcon type={businessType} className="h-2.5 w-2.5 text-slate-600" />
                <span>{SECTOR_TAG[businessType]}</span>
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 whitespace-nowrap pt-0.5 border-t border-slate-100">
            <span className="font-display font-bold text-[14px] tabular-nums text-slate-900">
              {formattedScore}
              <span className="text-[11px] font-sans text-slate-600 font-medium">/100</span>
            </span>

            <span
              className={cn(
                "text-[10.5px] font-semibold px-2.5 py-0.5 rounded-full border shrink-0",
                palette.badge
              )}
            >
              {classification}
            </span>
          </div>

          <div
            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-3 w-3 rotate-45 bg-white border-r border-b border-slate-300 pointer-events-none"
            aria-hidden="true"
          />
        </div>

        <div className="relative mt-2.5 flex h-4 w-4 items-center justify-center">
          <span
            className={cn("absolute h-3.5 w-3.5 rounded-full animate-marker-pulse", palette.dotClass)}
            aria-hidden="true"
          />
          <span
            className={cn(
              "relative h-3.5 w-3.5 rounded-full ring-[3px] ring-white shadow-[0_2px_8px_rgba(15,23,42,0.35)]",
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
      className="group relative custom-map-pin h-10 min-w-[68px] flex items-center justify-center gap-1.5 rounded-full bg-white border-[1.5px] border-slate-400/90 ring-1 ring-slate-900/10 px-3 py-1 shadow-[0_4px_12px_rgba(15,23,42,0.22)] text-slate-900 text-[13px] font-bold cursor-pointer select-none transition-transform duration-150 ease-out hover:scale-[1.06] hover:border-slate-900 focus-visible:scale-[1.06] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span
        className={cn("h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10", palette.dotClass)}
        aria-hidden="true"
      />
      <span className="tabular-nums">{formattedScore}</span>
      {businessType && <SectorIcon type={businessType} className="h-3 w-3 shrink-0 text-slate-600" />}

      {shortTitle && (
        <div
          className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-150 z-30 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white shadow-hud"
          aria-hidden="true"
        >
          {formatBalancedText(shortTitle)}
        </div>
      )}
    </div>
  );
}
