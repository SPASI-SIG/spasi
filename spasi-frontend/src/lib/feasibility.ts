import type { FeasibilityClassification } from "@/types/spatial";

export const FEASIBILITY_THRESHOLDS = {
  layak: 50,
  sangatLayak: 80,
} as const;

export function classifyScore(score: number): FeasibilityClassification {
  if (score >= FEASIBILITY_THRESHOLDS.sangatLayak) {
    return "Sangat Layak";
  }
  if (score >= FEASIBILITY_THRESHOLDS.layak) {
    return "Layak";
  }
  return "Kurang Layak";
}

export function formatScore(score: number): string {
  return Number.isFinite(score) ? score.toFixed(1) : "0.0";
}

export interface FeasibilityPaletteToken {
  dotClass: string;
  dot: string;
  badge: string;
  barClass: string;
  tintClass: string;
  badgeDark: string;
  zone: string;
  zoneDark: string;
  label: FeasibilityClassification;
}

export const FEASIBILITY_PALETTE: Record<FeasibilityClassification, FeasibilityPaletteToken> = {
  "Sangat Layak": {
    dotClass: "bg-tier-success-dot",
    dot: "#16A34A",
    badge: "bg-tier-success-bg border-tier-success-bg text-tier-success-text",
    barClass: "bg-tier-success-dot",
    tintClass: "bg-tier-success-subtle border-tier-success-border",
    badgeDark: "bg-emerald-400/20 border-emerald-400/35 text-emerald-300",
    zone: "#DCFCE7",
    zoneDark: "rgba(22, 163, 74, 0.25)",
    label: "Sangat Layak",
  },
  Layak: {
    dotClass: "bg-tier-warning-dot",
    dot: "#D97706",
    badge: "bg-tier-warning-bg border-tier-warning-bg text-tier-warning-text",
    barClass: "bg-tier-warning-dot",
    tintClass: "bg-tier-warning-subtle border-tier-warning-border",
    badgeDark: "bg-amber-400/20 border-amber-400/35 text-amber-300",
    zone: "#FEF3C7",
    zoneDark: "rgba(217, 119, 6, 0.22)",
    label: "Layak",
  },
  "Kurang Layak": {
    dotClass: "bg-tier-danger-dot",
    dot: "#DC2626",
    badge: "bg-tier-danger-bg border-tier-danger-bg text-tier-danger-text",
    barClass: "bg-tier-danger-dot",
    tintClass: "bg-tier-danger-subtle border-tier-danger-border",
    badgeDark: "bg-rose-400/20 border-rose-400/35 text-rose-300",
    zone: "#FEE2E2",
    zoneDark: "rgba(220, 38, 38, 0.22)",
    label: "Kurang Layak",
  },
};

export const FEASIBILITY_STRIP_ZONES = [
  FEASIBILITY_PALETTE["Kurang Layak"].zone,
  FEASIBILITY_PALETTE["Layak"].zone,
  FEASIBILITY_PALETTE["Sangat Layak"].zone,
] as const;

export const FEASIBILITY_STRIP_ZONES_DARK = [
  FEASIBILITY_PALETTE["Kurang Layak"].zoneDark,
  FEASIBILITY_PALETTE["Layak"].zoneDark,
  FEASIBILITY_PALETTE["Sangat Layak"].zoneDark,
] as const;
