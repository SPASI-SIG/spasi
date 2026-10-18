"use client";

import Link from "next/link";
import {
  classifyScore,
  FEASIBILITY_PALETTE,
  FEASIBILITY_STRIP_ZONES_DARK,
} from "@/lib/feasibility";
import { analysisHref, SECTORS } from "@/lib/sectors";
import type { HubStats, KpiInfographicData, RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";

interface ScoreOverviewCardProps {
  stats: HubStats | null;
  kpi: KpiInfographicData | null;
  analyses: RecentAnalysis[] | null;
  selectedId: string | null;
  onSelect?: (id: string) => void;
}

/**
 * Card 1: Score Distribution Strip (0-100)
 * Visualisasi sebaran skor lokasi terhadap ambang 50 / 80 dengan sinkronisasi seleksi dwiarah.
 */
export function ScoreOverviewCard({
  stats,
  kpi,
  analyses,
  selectedId,
  onSelect,
}: ScoreOverviewCardProps) {
  const averageScore = stats?.average_score ?? null;
  const hasData = averageScore !== null && (analyses?.length ?? 0) > 0;
  const avgClass = hasData ? classifyScore(averageScore) : null;
  const avgPalette = avgClass ? FEASIBILITY_PALETTE[avgClass] : null;

  const counts = kpi?.classification_counts ?? {
    sangat_layak: 0,
    layak: 0,
    kurang_layak: 0,
  };
  const totalCoverage = kpi?.total_coverage_km2 ?? 0;

  return (
    <article className="mesh-card-storm rounded-[22px] border border-white/15 p-5 shadow-sm text-white">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-sm font-medium text-white/70">Skor kelayakan rata-rata</h2>
          <div className="mt-1 flex items-baseline">
            {hasData ? (
              <>
                <span className="text-5xl font-semibold tabular-nums tracking-tight text-white leading-none">
                  {averageScore.toFixed(1)}
                </span>
                <span className="ml-1 text-base text-white/60">/100</span>
              </>
            ) : (
              <span className="text-5xl font-semibold tabular-nums tracking-tight text-white/40 leading-none">
                —
              </span>
            )}
          </div>
        </div>

        {avgPalette && (
          <span
            className={`mt-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${avgPalette.badgeDark}`}
          >
            {avgPalette.label}
          </span>
        )}
      </div>

      {/* Visual Artistry: 0-100 Score Distribution Strip */}
      <div
        className="relative mt-6 h-16"
        role="img"
        aria-label={
          hasData
            ? `Sebaran skor ${analyses?.length ?? 0} lokasi terhadap ambang klasifikasi`
            : "Belum ada lokasi yang dievaluasi"
        }
      >
        {/* Track Zones (0-50 Kurang Layak, 50-80 Layak, 80-100 Sangat Layak) */}
        <div className="absolute inset-x-0 top-5 flex h-3 overflow-hidden rounded-full bg-black/25 border border-white/10">
          <div
            className="h-full"
            style={{ width: "50%", backgroundColor: FEASIBILITY_STRIP_ZONES_DARK[0] }}
            title="Zona Kurang Layak (0–50)"
          />
          <div
            className="h-full"
            style={{ width: "30%", backgroundColor: FEASIBILITY_STRIP_ZONES_DARK[1] }}
            title="Zona Layak (50–80)"
          />
          <div
            className="h-full"
            style={{ width: "20%", backgroundColor: FEASIBILITY_STRIP_ZONES_DARK[2] }}
            title="Zona Sangat Layak (80–100)"
          />
        </div>

        {/* Vertical Marker Line: Rata-rata */}
        {hasData && (
          <div
            className="absolute top-1 h-11 w-px bg-white transition-[left] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
            style={{ left: `${Math.min(100, Math.max(0, averageScore))}%` }}
          >
            <span className="absolute -top-1 left-1.5 whitespace-nowrap font-mono text-xs font-medium text-white/90">
              rata-rata
            </span>
          </div>
        )}

        {/* Plotted Interactive Dots for Each Analysis */}
        {analyses?.map((item) => {
          const isSelected = item.analysis_id === selectedId;
          const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];

          return (
            <button
              key={item.analysis_id}
              type="button"
              onClick={() => onSelect?.(item.analysis_id)}
              title={`${item.title} · ${item.score.toFixed(1)} (${item.classification})`}
              aria-label={`${item.title}, skor ${item.score.toFixed(1)}`}
              className={`absolute top-[26px] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-[transform,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                isSelected
                  ? "h-5 w-5 z-10 ring-2 ring-white ring-offset-2 ring-offset-[#22265E] shadow-[0_0_12px_#38bdf8]"
                  : "h-3.5 w-3.5 z-0 shadow-[0_0_0_1px_rgba(255,255,255,0.2)]"
              }`}
              style={{
                left: `${Math.min(100, Math.max(0, item.score))}%`,
                backgroundColor: palette.dot,
              }}
            />
          );
        })}

        {/* Axis Ticks */}
        <div className="absolute inset-x-0 top-11 flex justify-between font-mono text-xs tabular-nums text-white/50">
          <span>0</span>
          <span className="absolute left-[50%] -translate-x-1/2">50</span>
          <span className="absolute left-[80%] -translate-x-1/2">80</span>
          <span>100</span>
        </div>
      </div>

      {/* Footer Legend */}
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-white/80">
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: FEASIBILITY_PALETTE["Sangat Layak"].dot }}
          />
          <b className="font-semibold text-white tabular-nums">
            {counts.sangat_layak}
          </b>{" "}
          Sangat Layak
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: FEASIBILITY_PALETTE["Layak"].dot }}
          />
          <b className="font-semibold text-white tabular-nums">{counts.layak}</b>{" "}
          Layak
        </span>
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: FEASIBILITY_PALETTE["Kurang Layak"].dot }}
          />
          <b className="font-semibold text-white tabular-nums">
            {counts.kurang_layak}
          </b>{" "}
          Kurang Layak
        </span>

        <span className="ml-auto text-white/60 font-mono text-xs tabular-nums">
          Cakupan {totalCoverage.toLocaleString("id-ID")} km²
        </span>
      </div>
    </article>
  );
}

interface SectorBulletCardProps {
  kpi: KpiInfographicData | null;
}

/**
 * Card 2: Per-Sector Bullet Chart
 * 3 baris sektor (Kuliner, Ritel, Jasa) dengan transform: scaleX GPU fill, tick 50/80,
 * dan aksi langsung 'Mulai →' untuk sektor kosong (mengintegrasikan quick launch).
 */
export function SectorBulletCard({ kpi }: SectorBulletCardProps) {
  const sectorOrder: { id: BusinessType; displayName: string }[] = [
    { id: "fnb", displayName: "Kuliner" },
    { id: "retail", displayName: "Ritel" },
    { id: "services", displayName: "Jasa" },
  ];

  const distribution = kpi?.sector_distribution ?? {
    fnb: { count: 0, avg_score: 0 },
    retail: { count: 0, avg_score: 0 },
    services: { count: 0, avg_score: 0 },
  };

  return (
    <article className="mesh-card-cobalt flex flex-col justify-between rounded-[22px] border border-white/15 p-5 shadow-sm text-white">
      <h2 className="text-sm font-medium text-white/70">Per sektor</h2>

      <div className="mt-4 flex flex-1 flex-col justify-around gap-3.5">
        {sectorOrder.map(({ id, displayName }) => {
          const item = distribution[id] ?? { count: 0, avg_score: 0 };
          const sectorMeta = SECTORS[id];

          if (item.count === 0) {
            return (
              <div key={id} className="flex items-center justify-between text-[13px] py-1 text-white/80">
                <span className="font-medium text-white/90">
                  {displayName} <span className="font-normal text-white/50">· belum ada</span>
                </span>
                <Link
                  href={analysisHref(sectorMeta)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#7dd3fc] hover:text-white transition-[transform,color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97]"
                  title={`Mulai analisis sektor ${displayName}`}
                >
                  Mulai →
                </Link>
              </div>
            );
          }

          const classification = classifyScore(item.avg_score);
          const palette = FEASIBILITY_PALETTE[classification];
          const scaleX = Math.min(1, Math.max(0, item.avg_score / 100));

          return (
            <div key={id}>
              <div className="flex items-baseline justify-between text-[13px]">
                <span className="font-semibold text-white">
                  {displayName}{" "}
                  <span className="font-normal text-white/50">· {item.count}</span>
                </span>
                <span className="font-semibold tabular-nums text-white">
                  {item.avg_score.toFixed(1)}
                </span>
              </div>

              {/* Horizontal Bullet Bar with GPU scaleX */}
              <div className="relative mt-1.5 h-2 rounded-full bg-black/25 border border-white/10 overflow-visible">
                <div
                  className="absolute inset-y-0 left-0 w-full rounded-full transition-transform duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] origin-left"
                  style={{
                    transform: `scaleX(${scaleX})`,
                    backgroundColor: palette.dot,
                  }}
                />
                {/* Threshold tick marks at 50% and 80% */}
                <span
                  className="pointer-events-none absolute -top-0.5 h-3 w-px bg-white/40"
                  style={{ left: "50%" }}
                  title="Ambang Layak (50%)"
                />
                <span
                  className="pointer-events-none absolute -top-0.5 h-3 w-px bg-white/40"
                  style={{ left: "80%" }}
                  title="Ambang Sangat Layak (80%)"
                />
              </div>
            </div>
          );
        })}
      </div>
    </article>
  );
}

interface HubKpiInfographicProps {
  kpi: KpiInfographicData | null;
  stats?: HubStats | null;
  analyses?: RecentAnalysis[] | null;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

/**
 * Komponen pembungkus Overview Cards yang menggantikan 6-tile bento saturated terdahulu.
 */
export function HubKpiInfographic({
  kpi,
  stats = null,
  analyses = null,
  selectedId = null,
  onSelect,
}: HubKpiInfographicProps) {
  return (
    <>
      <ScoreOverviewCard
        stats={stats}
        kpi={kpi}
        analyses={analyses}
        selectedId={selectedId}
        onSelect={onSelect}
      />
      <SectorBulletCard kpi={kpi} />
    </>
  );
}
