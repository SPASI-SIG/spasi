"use client";

import * as React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Layers, X } from "lucide-react";
import type { HubOverview, RecentAnalysis } from "@/types/home";
import { useIsDesktop } from "@/hooks/use-is-desktop";
import { cn } from "@/lib/utils";
import { PanelHeader } from "./PanelHeader";
import { LocationList } from "./LocationList";
import { DetailCard } from "./DetailCard";
import { SectorDistribution } from "./SectorDistribution";
import { AiConsult } from "./AiConsult";
import { SpatialParams } from "./SpatialParams";

export interface PortfolioPanelProps {
  overview: HubOverview | null;
  selectedAnalysis: RecentAnalysis | null;
  selectedAnalysisId: string | null;
  onSelect: (id: string) => void;
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSheetHeightChange?: (height: number) => void;
  className?: string;
}

export function PortfolioPanel({
  overview,
  selectedAnalysis,
  selectedAnalysisId,
  onSelect,
  isOpen = true,
  onOpenChange,
  onSheetHeightChange,
  className,
}: PortfolioPanelProps) {
  const isDesktop = useIsDesktop();
  const sheetRef = React.useRef<HTMLDivElement>(null);
  const [isScrolled, setIsScrolled] = React.useState(false);

  const handleScroll = (e: React.UIEvent<HTMLElement>) => {
    setIsScrolled(e.currentTarget.scrollTop > 4);
  };

  React.useEffect(() => {
    if (isDesktop || !isOpen || !sheetRef.current) {
      onSheetHeightChange?.(0);
      return;
    }

    const updateHeight = () => {
      if (sheetRef.current) {
        onSheetHeightChange?.(sheetRef.current.offsetHeight);
      }
    };

    updateHeight();

    const observer = new ResizeObserver(updateHeight);
    observer.observe(sheetRef.current);
    return () => observer.disconnect();
  }, [isDesktop, isOpen, onSheetHeightChange]);

  React.useEffect(() => {
    if (isDesktop || !isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange?.(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isDesktop, isOpen, onOpenChange]);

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

  const panelContent =
    overview && selectedAnalysis ? (
      <>
        <PanelHeader isScrolled={isScrolled} />
        <div className="flex flex-col gap-3 pt-3">
          <LocationList
            items={overview.recent_analyses}
            selectedId={selectedAnalysisId}
            onSelect={onSelect}
            subtitle={subtitle}
          />
          <div className="mx-6 h-px bg-border/60" aria-hidden="true" />
          <DetailCard
            item={selectedAnalysis}
            avgScore={overview.stats.average_score ?? selectedAnalysis.score}
          />
          <div className="mx-6 h-px bg-border/60" aria-hidden="true" />
          <SectorDistribution
            selectedAnalysis={selectedAnalysis}
            overview={overview}
          />
          <div className="mx-6 h-px bg-border/60" aria-hidden="true" />
          <AiConsult
            selectedAnalysis={selectedAnalysis}
            overview={overview}
          />
          <div className="mx-6 h-px bg-border/60" aria-hidden="true" />
          <SpatialParams item={selectedAnalysis} />
        </div>
      </>
    ) : (
      <div className="flex flex-col gap-4 animate-pulse" aria-label="Memuat data portofolio" role="status">
        {/* Header Skeleton */}
        <div className="h-16 w-full bg-surface border-b border-border/80 px-6 flex items-center justify-between">
          <div className="h-6 w-28 bg-shell/10 rounded-lg" />
          <div className="h-9 w-32 bg-shell/10 rounded-inner" />
        </div>

        {/* LocationList mini-cards */}
        <div className="mx-6 flex flex-col gap-2 pt-2">
          <div className="h-5 w-32 bg-shell/10 rounded" />
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-14 w-full rounded-inner bg-surface border border-border/80 p-3 flex items-center gap-3 shadow-xs">
              <div className="h-9 w-9 rounded-lg bg-shell/10 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-4 w-3/4 bg-shell/10 rounded" />
                <div className="h-3 w-1/2 bg-shell/10 rounded" />
              </div>
              <div className="h-5 w-10 bg-shell/10 rounded shrink-0" />
            </div>
          ))}
        </div>

        <div className="mx-6 h-px bg-border/60" aria-hidden="true" />

        {/* DetailCard skeleton */}
        <div className="mx-6 rounded-inner bg-surface border border-border/80 p-4 shadow-xs flex flex-col gap-4">
          <div className="flex justify-between items-center">
            <div className="h-5 w-36 bg-shell/10 rounded" />
            <div className="h-6 w-24 bg-shell/10 rounded-full" />
          </div>
          <div className="h-14 w-28 bg-shell/10 rounded" />
          <div className="h-3 w-full bg-shell/10 rounded-full" />
          <div className="h-6 w-3/4 bg-shell/10 rounded" />
          <div className="h-11 w-full bg-shell/10 rounded-inner" />
        </div>

        <div className="mx-6 h-px bg-border/60" aria-hidden="true" />

        {/* SectorDistribution skeleton */}
        <div className="mx-6 rounded-inner bg-surface border border-border/80 p-4 shadow-xs flex flex-col gap-3">
          <div className="h-5 w-36 bg-shell/10 rounded" />
          <div className="h-8 w-24 bg-shell/10 rounded" />
          <div className="h-1.5 w-full bg-shell/10 rounded-full" />
          <div className="h-1.5 w-full bg-shell/10 rounded-full" />
        </div>
      </div>
    );

  if (isDesktop) {
    return (
      <aside
        aria-label="Panel informasi lokasi"
        tabIndex={0}
        data-lenis-prevent
        onScroll={handleScroll}
        className={cn(
          "w-panel wide:w-panel-wide shrink-0 bg-panel-bg rounded-card shadow-sm scroll-thin scroll-pt-16 pb-8 overflow-y-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent flex flex-col h-full",
          className
        )}
      >
        {panelContent}
      </aside>
    );
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={onOpenChange} modal={false}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label="Buka ringkasan portofolio"
          className={cn(
            "fixed bottom-4 left-1/2 -translate-x-1/2 z-30 min-h-[40px] items-center gap-2 rounded-full bg-surface border border-border px-4 py-2 text-caption font-semibold text-text-primary shadow-floating transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
            isOpen ? "hidden" : "inline-flex"
          )}
        >
          <Layers className="h-4 w-4 text-accent" aria-hidden="true" />
          <span>Panel Informasi</span>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          ref={sheetRef}
          aria-label="Panel informasi lokasi"
          className="fixed inset-x-0 bottom-0 z-40 max-h-[70vh] sm:max-h-[60vh] rounded-t-card bg-panel-bg border-t border-x border-border shadow-floating overflow-hidden flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Dialog.Title className="sr-only">Panel Informasi Lokasi</Dialog.Title>
          <Dialog.Description className="sr-only">
            Informasi detail dan telemetri lokasi terpilih
          </Dialog.Description>

          {/* Drag Pill & Close Button Header */}
          <div className="relative flex items-center justify-center p-3 border-b border-border bg-surface shrink-0">
            <div className="h-1.5 w-12 rounded-full bg-border" aria-hidden="true" />
            <Dialog.Close asChild>
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-inner text-text-tertiary hover:text-text-primary hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
                aria-label="Tutup panel informasi"
              >
                <X className="h-5 w-5" />
              </button>
            </Dialog.Close>
          </div>

          <div
            tabIndex={0}
            data-lenis-prevent
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto overscroll-contain [scrollbar-gutter:stable] scroll-thin scroll-pt-16 pb-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {panelContent}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
