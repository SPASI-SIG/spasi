"use client";

import type { HubOverview, RecentAnalysis } from "@/types/home";
import { formatScore } from "@/lib/feasibility";
import { formatBalancedText } from "@/lib/utils";
import { LocationList } from "./LocationList";
import { DetailCard } from "./DetailCard";
import { PanelHero } from "./PanelHero";
import { PillButton } from "./PillButton";

export interface RingkasanContentProps {
  overview: HubOverview | null;
  selectedAnalysis: RecentAnalysis | null;
  selectedAnalysisId: string | null;
  onSelect: (id: string) => void;
  onOpenAnalysis: (item?: RecentAnalysis) => void;
  onClose: () => void;
}

export function RingkasanContent({
  overview,
  selectedAnalysis,
  selectedAnalysisId,
  onSelect,
  onOpenAnalysis,
  onClose,
}: RingkasanContentProps) {
  const subtitle =
    overview && overview.recent_analyses.length > 0
      ? `${overview.recent_analyses.length} lokasi dianalisis · terakhir ${
          overview.stats.last_analysis_at
            ? new Date(overview.stats.last_analysis_at).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "baru saja"
        }`
      : "Belum ada lokasi yang dianalisis";

  if (!overview) {
    return (
      <div className="flex flex-col" aria-label="Memuat data portofolio" role="status">
        <PanelHero eyebrow="Portofolio" title="Memuat portofolio…" onClose={onClose} />
        <div className="flex flex-col gap-5 animate-pulse px-6 pt-6">
          <div className="h-14 w-44 rounded-2xl bg-slate-100" />
          <div className="h-2.5 w-full rounded-full bg-slate-100" />
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-12 w-full rounded-2xl bg-slate-100/70" />
          ))}
        </div>
      </div>
    );
  }

  if (overview.recent_analyses.length === 0 || !selectedAnalysis) {
    return (
      <div className="flex flex-col">
        <PanelHero
          eyebrow="Portofolio"
          title="Belum ada lokasi"
          meta="Mulai evaluasi spasial pertama Anda untuk melihat skor kelayakan di sini."
          onClose={onClose}
        />
        <div className="px-6 pt-7 pb-10">
          <PillButton variant="primary" withArrow onClick={() => onOpenAnalysis()}>
            Mulai Analisis Lokasi
          </PillButton>
        </div>
      </div>
    );
  }

  const avgScore =
    overview.stats.average_score !== null ? formatScore(overview.stats.average_score) : "—";
  const coverageDisplay = overview.kpi.total_coverage_km2.toFixed(1).replace(".", ",");

  return (
    <div className="flex flex-col relative min-h-full">
      <PanelHero
        key={selectedAnalysis.analysis_id}
        eyebrow={`Portofolio · ${overview.recent_analyses.length} lokasi`}
        title={formatBalancedText(selectedAnalysis.title)}
        onClose={onClose}
      />

      <div className="relative -mt-6 z-10 w-full rounded-t-[28px] bg-white shadow-floating border-t border-slate-200/80 flex flex-col gap-7 px-6 pt-6 pb-10 panel-stagger">
        <DetailCard
          item={selectedAnalysis}
          overview={overview}
          onOpenAnalysis={() => onOpenAnalysis(selectedAnalysis)}
        />

        <section
          aria-label="Ringkasan performa portofolio"
          className="rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3.5"
        >
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
            Ringkasan Portofolio
          </span>
          <dl className="mt-2.5 grid grid-cols-3 divide-x divide-slate-200/90">
            <div className="pr-3">
              <dt className="text-[11px] text-slate-600">Rata-rata</dt>
              <dd className="mt-0.5 font-display text-[18px] font-bold text-slate-900 tabular-nums">
                {avgScore}
              </dd>
            </div>
            <div className="px-3">
              <dt className="text-[11px] text-slate-600">Sangat Layak</dt>
              <dd className="mt-0.5 font-display text-[18px] font-bold text-tier-success-text tabular-nums">
                {overview.stats.sangat_layak_count}
                <span className="text-[12px] font-sans font-medium text-slate-600">
                  /{overview.stats.total_analyses}
                </span>
              </dd>
            </div>
            <div className="pl-3">
              <dt className="text-[11px] text-slate-600">Cakupan</dt>
              <dd className="mt-0.5 font-display text-[18px] font-bold text-slate-900 tabular-nums">
                {coverageDisplay}
                <span className="ml-0.5 text-[11px] font-sans font-medium text-slate-600">
                  km²
                </span>
              </dd>
            </div>
          </dl>
        </section>

        <LocationList
          items={overview.recent_analyses}
          selectedId={selectedAnalysisId}
          onSelect={onSelect}
          subtitle={subtitle}
        />
      </div>
    </div>
  );
}
