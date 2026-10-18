"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api-client";
import { homeService } from "@/services/home.service";
import type { HubDataSource, HubOverview } from "@/types/home";
import { HubNavbar } from "./HubNavbar";
import { HubMiniMapWrapper } from "./HubMiniMapWrapper";
import { PortfolioPanel } from "./PortfolioPanel";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; data: HubOverview; source: HubDataSource }
  | { status: "error"; message: string };

export function HomeHub() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(true);
  const [sheetHeight, setSheetHeight] = useState(0);

  const load = useCallback(async () => {
    try {
      const result = await homeService.getOverview();
      setState({ status: "ready", data: result.data, source: result.source });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        router.replace("/login");
        return;
      }
      setState({
        status: "error",
        message: err instanceof ApiError ? err.message : "Gagal memuat data beranda.",
      });
    }
  }, [router]);

  useEffect(() => {
    void load();
  }, [load]);

  // Synchronize initial selectedAnalysisId when data becomes ready
  useEffect(() => {
    if (state.status === "ready" && state.data.recent_analyses.length > 0) {
      setSelectedAnalysisId((prev) => {
        const exists = state.data.recent_analyses.some((a) => a.analysis_id === prev);
        return exists ? prev : state.data.recent_analyses[0].analysis_id;
      });
    }
  }, [state]);

  const handleSelect = useCallback((id: string) => {
    setSelectedAnalysisId(id);
    setSheetOpen(true);
  }, []);

  const data = state.status === "ready" ? state.data : null;
  const selectedAnalysis =
    data?.recent_analyses.find((a) => a.analysis_id === selectedAnalysisId) ??
    data?.recent_analyses[0] ??
    null;

  return (
    <div className="bg-shell font-sans h-[100dvh] w-screen overflow-hidden text-text-primary p-3 wide:p-4">
      <main
        id="main-content"
        className="mx-auto flex h-full w-full max-w-[1920px] flex-col xl:flex-row gap-3 wide:gap-4 items-stretch pb-16 xl:pb-0"
      >
        {/* Navigation Sidebar */}
        <HubNavbar user={data?.user ?? null} />

        {/* Portfolio Info Panel */}
        <PortfolioPanel
          overview={data}
          selectedAnalysis={selectedAnalysis}
          selectedAnalysisId={selectedAnalysisId}
          onSelect={handleSelect}
          isOpen={sheetOpen}
          onOpenChange={setSheetOpen}
          onSheetHeightChange={setSheetHeight}
        />

        {/* Map Viewport */}
        <section
          aria-label="Peta Spasial"
          className="relative flex-1 h-full min-w-0 rounded-card overflow-hidden bg-surface shadow-sm"
        >
          {state.status === "error" && (
            <div
              role="alert"
              className="absolute top-4 left-4 right-4 z-30 flex items-center justify-between rounded-xl bg-status-danger-bg p-3.5 text-caption text-status-danger-text shadow-sm border border-status-danger-border"
            >
              <span>{state.message}</span>
              <button
                type="button"
                onClick={() => {
                  setState({ status: "loading" });
                  void load();
                }}
                className="min-h-[40px] rounded-xl bg-red-600 px-3.5 py-1 text-caption font-semibold text-white transition-colors hover:bg-red-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
              >
                Coba lagi
              </button>
            </div>
          )}

          <div className="relative h-full w-full">
            <HubMiniMapWrapper
              items={data?.recent_analyses ?? null}
              selectedId={selectedAnalysisId}
              onSelect={handleSelect}
              bottomPadding={sheetHeight}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
