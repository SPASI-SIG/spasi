"use client";

import { useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Row } from "@/components/ui/row";
import { FEASIBILITY_PALETTE } from "@/lib/feasibility";
import type { HubOverview, RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";

interface LocationMetricsBentoProps {
  selectedAnalysis: RecentAnalysis | null;
  overview: HubOverview | null;
}

const SECTOR_NAMES: Record<BusinessType, string> = {
  fnb: "Kuliner",
  retail: "Ritel",
  services: "Jasa",
};

export function LocationMetricsBento({
  selectedAnalysis,
  overview,
}: LocationMetricsBentoProps) {
  const [isAiExpanded, setIsAiExpanded] = useState(false);

  if (!selectedAnalysis || !overview) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 min-h-0">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="flex flex-col rounded-2xl border border-border bg-surface p-5 shadow-sm min-h-[180px] animate-pulse"
          >
            <div className="h-5 w-32 bg-canvas rounded-md" />
            <div className="mt-4 h-12 w-28 bg-canvas rounded-md" />
            <div className="mt-4 h-4 w-full bg-canvas rounded-md" />
          </div>
        ))}
      </div>
    );
  }

  const avgPortfolioScore = overview.stats.average_score ?? selectedAnalysis.score;
  const delta = selectedAnalysis.score - avgPortfolioScore;
  const deltaFormatted = `${delta >= 0 ? "+" : ""}${delta.toFixed(1)} dari rata-rata (${avgPortfolioScore.toFixed(1)})`;
  const palette =
    FEASIBILITY_PALETTE[selectedAnalysis.classification] ?? FEASIBILITY_PALETTE["Layak"];

  const tierSurfaceStyles = {
    "Sangat Layak": "bg-status-success-subtle border-status-success-border",
    Layak: "bg-status-warning-subtle border-status-warning-border",
    "Kurang Layak": "bg-status-danger-subtle border-status-danger-border",
  }[selectedAnalysis.classification] ?? "bg-surface border-border";

  const tierTextColor = {
    "Sangat Layak": "text-status-success-text",
    Layak: "text-status-warning-text",
    "Kurang Layak": "text-status-danger-text",
  }[selectedAnalysis.classification] ?? "text-text-primary";

  // Buffer Area calculation: pi * r^2 / 1,000,000
  const areaKm2 = (Math.PI * Math.pow(selectedAnalysis.radius_meters, 2)) / 1_000_000;

  // Sector ranking & distribution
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

  // Matched AI session for this location or fallback
  const matchedAiSession =
    overview.recent_ai_sessions.find(
      (s) => s.analysis_id === selectedAnalysis.analysis_id
    ) ??
    overview.recent_ai_sessions[0] ??
    null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1 min-h-0 font-sans">
      {/* ROW 1 - CARD 1: Skor & Benchmark (Tier Tinted) */}
      <Card
        as="article"
        aria-label="Skor dan Benchmark"
        className={`flex flex-col justify-between p-5 sm:p-6 ${tierSurfaceStyles}`}
      >
        <div className="flex items-center justify-between">
          <span className="text-[18px] font-semibold text-text-primary">Skor & Benchmark</span>
          <Chip variant="status" classification={selectedAnalysis.classification} dot>
            {selectedAnalysis.classification}
          </Chip>
        </div>

        {/* 72px Score */}
        <div className="flex items-baseline gap-2">
          <span className="text-[72px] leading-none font-semibold tabular-nums text-text-primary">
            {selectedAnalysis.score.toFixed(1)}
          </span>
          <span className="text-[24px] font-normal text-text-tertiary">/100</span>
        </div>

        {/* Delta Line at 18px / 600 in tier color */}
        <p className={`text-[18px] font-semibold tabular-nums ${tierTextColor}`}>
          {deltaFormatted}
        </p>

        {/* Benchmark Indicators */}
        <div className="grid grid-cols-2 gap-3 py-2 text-sm border-t border-b border-border/50">
          <div>
            <span className="text-xs text-text-tertiary">Batas Kelayakan</span>
            <p className="font-semibold tabular-nums text-text-primary">50.0 / 100</p>
          </div>
          <div>
            <span className="text-xs text-text-tertiary">Posisi Portofolio</span>
            <p className={`font-semibold ${tierTextColor}`}>
              {selectedAnalysis.score >= avgPortfolioScore ? "Di atas rata-rata" : "Di bawah rata-rata"}
            </p>
          </div>
        </div>

        {/* 12px Progress Track with solid tier fill & single average tick */}
        <div className="pt-1">
          <div className="relative h-3 w-full rounded-full bg-border overflow-hidden">
            <div
              className="h-full rounded-full transition-[width] duration-300"
              style={{
                width: `${Math.min(100, Math.max(0, selectedAnalysis.score))}%`,
                backgroundColor: palette.dot,
              }}
            />
            {/* Labeled average tick line */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-text-primary/70"
              style={{ left: `${Math.min(100, Math.max(0, avgPortfolioScore))}%` }}
              title={`Rata-rata portofolio: ${avgPortfolioScore.toFixed(1)}`}
            />
          </div>

          <div className="mt-1.5 flex items-center justify-between text-[13px] text-text-tertiary tabular-nums">
            <span>0</span>
            <span className="font-medium text-text-secondary">
              Rata-rata {avgPortfolioScore.toFixed(1)}
            </span>
            <span>100</span>
          </div>
        </div>
      </Card>

      {/* ROW 1 - CARD 2: Distribusi Sektor */}
      <Card
        as="article"
        aria-label="Distribusi Sektor"
        className="flex flex-col justify-between p-5 sm:p-6"
      >
        <div className="flex items-center justify-between">
          <span className="text-[18px] font-semibold text-text-primary">Distribusi Sektor</span>
        </div>

        {/* Headline Stat: ~40px font-semibold */}
        <div>
          <p className="text-[14px] text-text-secondary">Peringkat sektor {sectorDisplayName}:</p>
          <div className="mt-1 text-[40px] leading-tight font-semibold tabular-nums text-text-primary">
            #{rankDisplay}{" "}
            <span className="text-[18px] font-normal text-text-secondary">
              dari {sameSectorItems.length} lokasi
            </span>
          </div>
        </div>

        {/* Sektor Telemetry */}
        <div className="grid grid-cols-2 gap-3 py-2 text-sm border-t border-b border-border/50">
          <div>
            <span className="text-xs text-text-tertiary">Total Titik Sektor</span>
            <p className="font-semibold tabular-nums text-text-primary">{sectorDist.count} lokasi</p>
          </div>
          <div>
            <span className="text-xs text-text-tertiary">Rata-rata Sektor</span>
            <p className="font-semibold tabular-nums text-text-primary">{sectorDist.avg_score.toFixed(1)}/100</p>
          </div>
        </div>

        {/* Sector Locations Comparison with single average tick */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between text-[13px] text-text-tertiary">
            <span>Lokasi Sektor</span>
            <span className="font-medium text-text-secondary">Rata-rata {sectorDist.avg_score.toFixed(1)}</span>
          </div>

          <div className="space-y-2.5 relative">
            {sameSectorItems.slice(0, 2).map((item) => {
              const itemPalette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];
              const isCurrent = item.analysis_id === selectedAnalysis.analysis_id;
              return (
                <div key={item.analysis_id} className="space-y-1">
                  <div className="flex items-center justify-between text-[14px]">
                    <span className={`truncate max-w-[160px] ${isCurrent ? "font-semibold text-text-primary" : "text-text-secondary"}`}>
                      {item.title.split("—")[0].trim()}
                    </span>
                    <span className="font-medium tabular-nums text-text-primary">
                      {item.score.toFixed(1)}
                    </span>
                  </div>
                  <div className="relative h-2.5 w-full rounded-full bg-border overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.min(100, Math.max(0, item.score))}%`,
                        backgroundColor: itemPalette.dot,
                      }}
                    />
                  </div>
                </div>
              );
            })}

            {/* Single tick mark at sector average */}
            <div
              className="absolute -top-1 bottom-0 w-0.5 bg-text-primary/70 pointer-events-none"
              style={{ left: `${Math.min(100, Math.max(0, sectorDist.avg_score))}%` }}
              title={`Rata-rata sektor: ${sectorDist.avg_score.toFixed(1)}`}
            />
          </div>
        </div>
      </Card>

      {/* ROW 2 - CARD 3: Parameter Spasial (56px Rows with 1px dividers) */}
      <Card
        as="article"
        aria-label="Parameter Spasial"
        className="flex flex-col justify-between p-5 sm:p-6"
      >
        <div className="flex items-center justify-between pb-1">
          <span className="text-[18px] font-semibold text-text-primary">Parameter Spasial</span>
        </div>

        <div className="flex flex-col">
          <Row
            label="Radius Buffer"
            value={`${selectedAnalysis.radius_meters.toLocaleString("id-ID")} m`}
          />
          <Row
            label="Luas Area"
            value={`${areaKm2.toFixed(2)} km²`}
          />
          <Row
            label="Koordinat"
            value={`${selectedAnalysis.coordinates[0].toFixed(4)}, ${selectedAnalysis.coordinates[1].toFixed(4)}`}
          />
          <Row
            label="Karakteristik Zona"
            value="Zona Komersial Terpadu"
          />
        </div>

        <p className="text-xs text-text-tertiary pt-2 border-t border-border">
          *Dihitung menggunakan buffer Euclidean spasial standar radius terdefinisi.
        </p>
      </Card>

      {/* ROW 2 - CARD 4: Konsultasi AI Terkini (Accent Soft Tint) */}
      <Card
        as="article"
        variant="softAccent"
        aria-label="Konsultasi AI Terkini"
        className="flex flex-col justify-between p-5 sm:p-6"
      >
        <div className="flex items-center justify-between">
          <span className="text-[18px] font-semibold text-text-primary">Konsultasi AI Terkini</span>
        </div>

        {matchedAiSession ? (
          <div className="flex flex-col gap-2">
            {/* Question wraps to 2 lines at 16px/600 without ellipsis */}
            <p className="text-[16px] font-semibold text-text-primary line-clamp-2 leading-snug">
              &ldquo;{matchedAiSession.last_prompt}&rdquo;
            </p>
            {/* Full answer at 15px, line-height 1.6 */}
            <p
              className={`text-[15px] leading-[1.6] text-text-secondary ${
                isAiExpanded ? "" : "line-clamp-4"
              }`}
            >
              {matchedAiSession.last_reply_snippet}
            </p>
            {matchedAiSession.last_reply_snippet.length > 120 && (
              <button
                type="button"
                onClick={() => setIsAiExpanded(!isAiExpanded)}
                className="self-start min-h-[40px] px-1 py-1 flex items-center text-[14px] font-medium text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
              >
                {isAiExpanded ? "Sembunyikan" : "Baca selengkapnya"}
              </button>
            )}
          </div>
        ) : (
          <div className="py-4 text-center text-text-secondary">
            <p className="text-[15px] font-medium">Belum ada sesi AI untuk lokasi ini.</p>
          </div>
        )}

        {/* Spatial context bar */}
        <div className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg bg-accent-soft/80 text-xs text-text-secondary border border-blue-200/60">
          <span className="font-semibold text-accent">Konteks Spasial:</span>
          <span className="truncate">Radius {selectedAnalysis.radius_meters}m · {sectorDisplayName}</span>
        </div>

        {/* Pinned Footer */}
        <div className="flex items-center justify-between border-t border-blue-200 pt-3">
          <span className="text-[13px] text-text-secondary tabular-nums font-medium">
            {matchedAiSession?.data_references_count
              ? `${matchedAiSession.data_references_count} rujukan data`
              : "Basis spasial"}
          </span>

          <Link
            href={
              matchedAiSession
                ? `/workspace/analysis?analysis_id=${encodeURIComponent(
                    matchedAiSession.analysis_id
                  )}&session_id=${encodeURIComponent(matchedAiSession.session_id)}`
                : `/workspace/analysis?analysis_id=${encodeURIComponent(
                    selectedAnalysis.analysis_id
                  )}`
            }
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-accent bg-surface px-4 py-1.5 text-sm font-semibold text-accent shadow-xs hover:bg-accent-soft transition-[transform,background-color] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
            title="Lanjutkan konsultasi AI di ruang analisis"
          >
            <span>Lanjutkan →</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
