"use client";

import type { HubOverview, RecentAnalysis } from "@/types/home";
import { formatBalancedText } from "@/lib/utils";
import { LocationList } from "./LocationList";
import { DetailCard } from "./DetailCard";
import { AiConsult } from "./AiConsult";
import { PanelHero } from "./PanelHero";
import { PillButton } from "./PillButton";

export interface RingkasanContentProps {
  overview: HubOverview | null;
  selectedAnalysis: RecentAnalysis | null;
  selectedAnalysisId: string | null;
  onSelect: (id: string) => void;
  onOpenAnalysis: () => void;
  onOpenAi: () => void;
  onClose: () => void;
}

export function RingkasanContent({
  overview,
  selectedAnalysis,
  selectedAnalysisId,
  onSelect,
  onOpenAnalysis,
  onOpenAi,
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
        <PanelHero eyebrow="Portofolio" title="Memuat portofolio…" onClose={onClose} className="h-[190px] shrink-0" />
        <div className="flex flex-col gap-6 animate-pulse px-7 pt-8">
          <div className="h-16 w-40 rounded-2xl bg-slate-100" />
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
          className="h-[190px] shrink-0"
        />
        <div className="px-7 pt-8 pb-12">
          <PillButton variant="primary" withArrow onClick={onOpenAnalysis}>
            Mulai Analisis Lokasi
          </PillButton>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col relative min-h-full">
      <PanelHero
        key={selectedAnalysis.analysis_id}
        eyebrow={`Portofolio · ${overview.recent_analyses.length} lokasi`}
        title={formatBalancedText(selectedAnalysis.title)}
        onClose={onClose}
        className="h-[190px] shrink-0"
      />

      <div className="relative -mt-7 z-10 w-full rounded-t-[32px] bg-white shadow-floating border-t border-slate-100 flex flex-col gap-14 px-7 pt-8 pb-14 panel-stagger">
        <DetailCard
          item={selectedAnalysis}
          overview={overview}
          onOpenAnalysis={onOpenAnalysis}
        />

        <LocationList
          items={overview.recent_analyses}
          selectedId={selectedAnalysisId}
          onSelect={onSelect}
          subtitle={subtitle}
        />

        <AiConsult
          selectedAnalysis={selectedAnalysis}
          overview={overview}
          onOpenAi={onOpenAi}
        />
      </div>
    </div>
  );
}
