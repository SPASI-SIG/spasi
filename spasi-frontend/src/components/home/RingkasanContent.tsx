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
  if (!overview) {
    return (
      <div className="flex flex-col" aria-label="Memuat data portofolio" role="status">
        <PanelHero title="Memuat portofolio…" onClose={onClose} />
        <div className="flex flex-col gap-6 animate-pulse px-[28px] pt-[28px]">
          <div className="h-14 w-44 rounded-2xl bg-slate-100" />
          <div className="h-2.5 w-full rounded-full bg-slate-100" />
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-14 w-full rounded-2xl bg-slate-100/70" />
          ))}
        </div>
      </div>
    );
  }

  if (overview.recent_analyses.length === 0 || !selectedAnalysis) {
    return (
      <div className="flex flex-col">
        <PanelHero
          title="Belum ada lokasi"
          meta="Mulai evaluasi spasial pertama Anda untuk melihat skor kelayakan di sini."
          onClose={onClose}
        />
        <div className="px-[28px] pt-[28px] pb-[48px]">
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
        title={formatBalancedText(selectedAnalysis.title)}
        onClose={onClose}
      />

      <div className="relative -mt-6 z-10 w-full rounded-t-[28px] bg-white shadow-floating flex flex-col gap-[36px] px-[28px] pt-[28px] pb-[48px] panel-stagger">
        <DetailCard
          item={selectedAnalysis}
          overview={overview}
          onOpenAnalysis={() => onOpenAnalysis(selectedAnalysis)}
        />

        <section aria-label="Ringkasan performa portofolio" className="flex flex-col gap-3.5">
          <h3 className="font-display text-[17px] font-semibold text-slate-900 leading-snug">
            Ringkasan Portofolio
          </h3>
          <dl className="grid grid-cols-3 gap-4 rounded-2xl bg-slate-50/90 px-5 py-4">
            <div>
              <dt className="text-[13px] text-slate-500">Rata-rata</dt>
              <dd className="mt-1 font-display text-[22px] font-bold text-slate-900 tabular-nums leading-none">
                {avgScore}
              </dd>
            </div>
            <div>
              <dt className="text-[13px] text-slate-500">Sangat Layak</dt>
              <dd className="mt-1 font-display text-[22px] font-bold text-tier-success-text tabular-nums leading-none">
                {overview.stats.sangat_layak_count}
                <span className="ml-0.5 text-[14px] font-sans font-medium text-slate-500">
                  /{overview.stats.total_analyses}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-[13px] text-slate-500">Cakupan</dt>
              <dd className="mt-1 font-display text-[22px] font-bold text-slate-900 tabular-nums leading-none">
                {coverageDisplay}
                <span className="ml-1 text-[13px] font-sans font-medium text-slate-500">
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
        />
      </div>
    </div>
  );
}
