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
import { AiConsult } from "./AiConsult";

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
        <div className="px-6 wide:px-7 flex flex-col">
          {/* Section 1: Lokasi Terkini (padded 32px top and bottom) */}
          <div className="py-8">
            <LocationList
              items={overview.recent_analyses}
              selectedId={selectedAnalysisId}
              onSelect={onSelect}
              subtitle={subtitle}
            />
          </div>

          {/* Inset 1px divider */}
          <div className="h-px bg-border w-full shrink-0" aria-hidden="true" />

          {/* Section 2: Subject, Score Card, Sector Rows, Actions (padded 32px top and bottom) */}
          <div className="py-8">
            <DetailCard
              item={selectedAnalysis}
              avgScore={overview.stats.average_score ?? selectedAnalysis.score}
              overview={overview}
            />
          </div>

          {/* Inset 1px divider */}
          <div className="h-px bg-border w-full shrink-0" aria-hidden="true" />

          {/* Section 3: Konsultasi AI Terkini (padded 32px top and bottom) */}
          <div className="py-8">
            <AiConsult
              selectedAnalysis={selectedAnalysis}
              overview={overview}
            />
          </div>
        </div>
      </>
    ) : (
      <div className="flex flex-col gap-6 animate-pulse p-6" aria-label="Memuat data portofolio" role="status">
        {/* Header Skeleton */}
        <div className="h-[72px] w-full flex items-center justify-between border-b border-border/80">
          <div className="h-6 w-28 bg-shell/10 rounded-[10px]" />
          <div className="h-10 w-32 bg-shell/10 rounded-[12px]" />
        </div>

        {/* LocationList skeleton */}
        <div className="flex flex-col gap-2">
          <div className="h-5 w-32 bg-shell/10 rounded" />
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-[60px] w-full rounded-[12px] bg-shell/5 p-3 flex items-center gap-3">
              <div className="h-[36px] w-[36px] rounded-[10px] bg-shell/10 shrink-0" />
              <div className="flex-1 space-y-1.5">
                <div className="h-4 w-3/4 bg-shell/10 rounded" />
                <div className="h-3.5 w-1/2 bg-shell/10 rounded" />
              </div>
              <div className="h-5 w-8 bg-shell/10 rounded shrink-0" />
            </div>
          ))}
        </div>

        {/* Detail section skeleton */}
        <div className="flex flex-col gap-4">
          <div className="h-6 w-48 bg-shell/10 rounded" />
          <div className="h-4 w-28 bg-shell/10 rounded" />
          <div className="h-5 w-full bg-shell/10 rounded" />
          <div className="h-32 w-full bg-shell/5 rounded-[16px] p-4" />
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
          "w-panel wide:w-panel-wide shrink-0 bg-surface rounded-[16px] shadow-sm scrollbar-none overflow-x-hidden scroll-pt-[72px] pb-12 overflow-y-auto overscroll-contain focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent flex flex-col h-full",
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
            "fixed bottom-4 left-1/2 -translate-x-1/2 z-30 min-h-[40px] items-center gap-2 rounded-[12px] bg-surface border border-border px-4 py-2 text-[14px] font-medium text-text-primary shadow-floating transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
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
          className="fixed inset-x-0 bottom-0 z-40 max-h-[70vh] sm:max-h-[60vh] rounded-t-[16px] bg-surface border-t border-x border-border shadow-floating overflow-hidden flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
                className="absolute right-3 top-1/2 -translate-y-1/2 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-[12px] text-text-secondary hover:text-text-primary hover:bg-accent-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors"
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
            className="flex-1 overflow-y-auto overscroll-contain scrollbar-none overflow-x-hidden scroll-pt-[72px] pb-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            {panelContent}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
