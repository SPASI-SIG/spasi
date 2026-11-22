"use client";

import { ArrowUpRight } from "lucide-react";
import type { HubOverview, RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { formatScore } from "@/lib/feasibility";
import { formatBalancedText } from "@/lib/utils";
import { DetailCard } from "./DetailCard";
import { PanelHero } from "./PanelHero";
import { PillButton } from "./PillButton";

export interface RingkasanContentProps {
  overview: HubOverview | null;
  view: "overview" | "detail";
  selectedAnalysis: RecentAnalysis | null;
  onBackToOverview: () => void;
  onInspectAnalysis: (id: string) => void;
  onOpenAnalysis: (item?: RecentAnalysis) => void;
  onStartNewAnalysis: () => void;
  onClose: () => void;
}

const SECTOR_LABELS: Record<BusinessType, string> = {
  fnb: "Kuliner (F&B)",
  retail: "Ritel",
  services: "Jasa",
};

const SECTOR_ORDER: BusinessType[] = ["fnb", "retail", "services"];

export function RingkasanContent({
  overview,
  view,
  selectedAnalysis,
  onBackToOverview,
  onInspectAnalysis,
  onOpenAnalysis,
  onStartNewAnalysis,
  onClose,
}: RingkasanContentProps) {
  if (!overview) {
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden" aria-label="Memuat data portofolio" role="status">
        <PanelHero title="Ringkasan" meta="Memuat data portofolio…" onClose={onClose} />
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none rounded-t-[28px] bg-white px-[32px] py-[16px] sm:px-[48px] sm:py-[24px] flex flex-col gap-6 animate-pulse">
          <div className="h-12 w-44 rounded-2xl bg-slate-100" />
          <div className="h-3 w-full rounded-full bg-slate-100" />
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-14 w-full rounded-2xl bg-slate-100/70" />
          ))}
        </div>
      </div>
    );
  }

  if (overview.recent_analyses.length === 0) {
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <PanelHero title="Ringkasan" meta="Belum ada lokasi dievaluasi" onClose={onClose} />
        <div
          tabIndex={0}
          data-lenis-prevent
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none rounded-t-[28px] bg-white px-[32px] py-[16px] sm:px-[48px] sm:py-[24px] flex flex-col gap-6 focus-visible:outline-none"
        >
          <p className="text-type-body text-slate-600">
            Mulai evaluasi spasial pertama Anda untuk melihat ringkasan portofolio dan skor kelayakan di sini.
          </p>
          <div>
            <PillButton variant="primary" withArrow onClick={onStartNewAnalysis}>
              Mulai Analisis Lokasi
            </PillButton>
          </div>
        </div>
      </div>
    );
  }

  if (view === "detail" && selectedAnalysis) {
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <PanelHero
          key={selectedAnalysis.analysis_id}
          onBack={onBackToOverview}
          backLabel="Kembali ke Ringkasan"
          title={formatBalancedText(selectedAnalysis.title)}
          meta={SECTOR_LABELS[selectedAnalysis.business_type]}
          onClose={onClose}
        />

        <div
          tabIndex={0}
          data-lenis-prevent
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none rounded-t-[28px] bg-white px-[32px] py-[16px] sm:px-[48px] sm:py-[24px] flex flex-col gap-8 focus-visible:outline-none"
        >
          <DetailCard
            item={selectedAnalysis}
            overview={overview}
            onOpenAnalysis={() => onOpenAnalysis(selectedAnalysis)}
          />
        </div>
      </div>
    );
  }

  const avgScore =
    overview.stats.average_score !== null
      ? formatScore(overview.stats.average_score).replace(".", ",")
      : "—";
  const coverageDisplay = overview.kpi.total_coverage_km2.toFixed(1).replace(".", ",");
  const avgRadiusMeters = overview.kpi.average_radius_meters;
  const avgRadiusLabel =
    avgRadiusMeters >= 1000
      ? `${(avgRadiusMeters / 1000).toFixed(1).replace(".", ",")} km`
      : `${avgRadiusMeters.toLocaleString("id-ID")} m`;

  const counts = overview.kpi.classification_counts;
  const totalClassified = Math.max(
    1,
    counts.sangat_layak + counts.layak + counts.kurang_layak
  );
  const sangatLayakPct = (counts.sangat_layak / totalClassified) * 100;
  const layakPct = (counts.layak / totalClassified) * 100;
  const kurangLayakPct = (counts.kurang_layak / totalClassified) * 100;

  const topItem = [...overview.recent_analyses].sort((a, b) => b.score - a.score)[0] ?? null;

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <PanelHero
        title="Ringkasan"
        meta={`${overview.user.name} · ${overview.stats.total_analyses} lokasi dievaluasi`}
        onClose={onClose}
      />

      <div
        tabIndex={0}
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none rounded-t-[28px] bg-white px-[32px] py-[16px] sm:px-[48px] sm:py-[24px] flex flex-col gap-8 focus-visible:outline-none"
      >
        <section aria-label="Performa portofolio" className="flex flex-col gap-5">
          <h3 className="font-display text-type-body font-semibold text-slate-900">
            Performa Portofolio
          </h3>

          <dl className="grid grid-cols-2 gap-6">
            <div>
              <dt className="text-type-secondary text-slate-500">Skor Rata-rata</dt>
              <dd className="mt-1 flex items-baseline">
                <span className="font-display text-type-header font-bold text-slate-900 tabular-nums">
                  {avgScore}
                </span>
                <span className="ml-1 text-type-label font-medium text-slate-400">/100</span>
              </dd>
            </div>
            <div>
              <dt className="text-type-secondary text-slate-500">Kesiapan Keputusan</dt>
              <dd className="mt-1 font-display text-type-header font-bold text-accent tabular-nums">
                {overview.kpi.decision_readiness_score}%
              </dd>
            </div>
          </dl>

          <dl className="grid grid-cols-2 gap-4 rounded-2xl bg-slate-50/90 px-5 py-4">
            <div>
              <dt className="text-type-secondary text-slate-500">Total Cakupan</dt>
              <dd className="mt-1 text-type-body font-semibold text-slate-900 tabular-nums">
                {coverageDisplay}
                <span className="ml-1 text-type-label font-normal text-slate-500">km²</span>
              </dd>
            </div>
            <div>
              <dt className="text-type-secondary text-slate-500">Rata-rata Radius</dt>
              <dd className="mt-1 text-type-body font-semibold text-slate-900 tabular-nums">
                {avgRadiusLabel}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-label="Distribusi kelayakan" className="flex flex-col gap-4">
          <h3 className="font-display text-type-body font-semibold text-slate-900">
            Distribusi Kelayakan
          </h3>

          <div
            className="flex h-4 w-full overflow-hidden rounded-full bg-slate-100"
            role="img"
            aria-label={`Sangat layak ${counts.sangat_layak}, layak ${counts.layak}, kurang layak ${counts.kurang_layak}`}
          >
            {sangatLayakPct > 0 && (
              <div
                className="bg-tier-success-dot transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
                style={{ width: `${sangatLayakPct}%` }}
              />
            )}
            {layakPct > 0 && (
              <div
                className="bg-tier-warning-dot transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
                style={{ width: `${layakPct}%` }}
              />
            )}
            {kurangLayakPct > 0 && (
              <div
                className="bg-tier-danger-dot transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
                style={{ width: `${kurangLayakPct}%` }}
              />
            )}
          </div>

          <dl className="grid grid-cols-3 gap-3">
            <div>
              <dt className="flex items-center gap-2 text-type-secondary text-slate-600">
                <span className="h-2 w-2 shrink-0 rounded-full bg-tier-success-dot" aria-hidden="true" />
                <span className="truncate">Sangat Layak</span>
              </dt>
              <dd className="mt-1 font-display text-type-body font-bold text-slate-900 tabular-nums">
                {counts.sangat_layak}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-type-secondary text-slate-600">
                <span className="h-2 w-2 shrink-0 rounded-full bg-tier-warning-dot" aria-hidden="true" />
                <span className="truncate">Layak</span>
              </dt>
              <dd className="mt-1 font-display text-type-body font-bold text-slate-900 tabular-nums">
                {counts.layak}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-2 text-type-secondary text-slate-600">
                <span className="h-2 w-2 shrink-0 rounded-full bg-tier-danger-dot" aria-hidden="true" />
                <span className="truncate">Kurang Layak</span>
              </dt>
              <dd className="mt-1 font-display text-type-body font-bold text-slate-900 tabular-nums">
                {counts.kurang_layak}
              </dd>
            </div>
          </dl>
        </section>

        <section aria-label="Sebaran sektor" className="flex flex-col gap-4">
          <h3 className="font-display text-type-body font-semibold text-slate-900">
            Sebaran Sektor
          </h3>

          <div className="flex flex-col gap-4">
            {SECTOR_ORDER.map((sectorKey) => {
              const sectorStats = overview.kpi.sector_distribution[sectorKey];
              const avgPct = Math.min(100, Math.max(0, sectorStats?.avg_score ?? 0));
              const scoreText =
                sectorStats && sectorStats.count > 0
                  ? formatScore(sectorStats.avg_score).replace(".", ",")
                  : "—";

              return (
                <div key={sectorKey} className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-type-body font-medium text-slate-900">
                      {SECTOR_LABELS[sectorKey]}
                    </span>
                    <span className="text-type-secondary text-slate-500 tabular-nums">
                      {sectorStats?.count ?? 0} lokasi · Skor {scoreText}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
                      style={{ width: `${avgPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section aria-label="Lokasi terbaik dan tindakan" className="flex flex-col gap-5">
          {topItem && (
            <button
              type="button"
              onClick={() => onInspectAnalysis(topItem.analysis_id)}
              className="group flex w-full items-center justify-between gap-4 rounded-2xl bg-slate-50/90 px-5 py-4 text-left hover:bg-accent-soft/70 active:scale-[0.99] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <div className="min-w-0">
                <span className="block text-type-label text-slate-500">Skor Tertinggi</span>
                <span className="mt-0.5 block font-display text-type-body font-semibold text-slate-900 truncate group-hover:text-accent">
                  {topItem.title}
                </span>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="font-display text-type-body font-bold text-tier-success-text tabular-nums">
                  {formatScore(topItem.score).replace(".", ",")}
                </span>
                <ArrowUpRight
                  className="h-4 w-4 text-slate-500 group-hover:text-accent transition-colors"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </div>
            </button>
          )}

          <div>
            <PillButton variant="primary" withArrow onClick={onStartNewAnalysis}>
              Mulai Analisis Baru
            </PillButton>
          </div>
        </section>
      </div>
    </div>
  );
}
