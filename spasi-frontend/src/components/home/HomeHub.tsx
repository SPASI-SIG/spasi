"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ApiError } from "@/lib/api-client";
import { homeService } from "@/services/home.service";
import type { HubDataSource, HubOverview } from "@/types/home";
import { HubNavbar } from "./HubNavbar";
import { HubMiniMapWrapper } from "./HubMiniMapWrapper";
import { RecentAnalysesList } from "./RecentAnalysesList";
import { LocationPreviewCard } from "./LocationPreviewCard";
import { LocationMetricsBento } from "./LocationMetricsBento";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; data: HubOverview; source: HubDataSource }
  | { status: "error"; message: string };

const overviewContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
    },
  },
};

export function HomeHub() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const isReduced = Boolean(shouldReduceMotion);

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

  const data = state.status === "ready" ? state.data : null;
  const selectedAnalysis =
    data?.recent_analyses.find((a) => a.analysis_id === selectedAnalysisId) ??
    data?.recent_analyses[0] ??
    null;

  const subtitle =
    data && data.recent_analyses.length > 0
      ? `${data.recent_analyses.length} lokasi dianalisis · terakhir ${
          data.stats.last_analysis_at
            ? new Date(data.stats.last_analysis_at).toLocaleDateString("id-ID", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "baru saja"
        }`
      : "Belum ada lokasi yang dianalisis";

  return (
    <div className="bg-canvas font-sans min-h-[100dvh] lg:h-[100dvh] lg:w-screen lg:overflow-hidden text-text-primary p-3 sm:p-4">
      <main
        id="main-content"
        className="mx-auto flex h-full w-full max-w-[1920px] flex-col gap-4 lg:flex-row lg:items-stretch"
      >
        {/* Navigation Sidebar */}
        <HubNavbar user={data?.user ?? null} />

        {/* 50/50 Split Grid */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0 lg:h-full">
          {/* LEFT COLUMN: Hero Spatial Map Viewport */}
          <section className="relative flex min-w-0 flex-col rounded-2xl min-h-[480px] lg:h-full overflow-hidden border border-border bg-surface shadow-sm">
            {state.status === "error" && (
              <div
                role="alert"
                className="absolute top-4 left-4 right-4 z-30 flex items-center justify-between rounded-xl bg-status-danger-bg p-3.5 text-xs text-status-danger-text shadow-sm border border-status-danger-bg"
              >
                <span>{state.message}</span>
                <button
                  type="button"
                  onClick={() => {
                    setState({ status: "loading" });
                    void load();
                  }}
                  className="min-h-[40px] rounded-xl bg-red-600 px-3.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-red-700 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2"
                >
                  Coba lagi
                </button>
              </div>
            )}

            {/* Map Viewport */}
            <div className="relative flex-1 w-full min-h-[480px] lg:min-h-0 lg:h-full">
              <HubMiniMapWrapper
                items={data?.recent_analyses ?? null}
                selectedId={selectedAnalysisId}
                onSelect={setSelectedAnalysisId}
              />
            </div>

            {/* Bottom Scrubber Tray */}
            <div className="pointer-events-none absolute inset-x-4 bottom-4 z-30">
              <RecentAnalysesList
                items={data?.recent_analyses ?? null}
                selectedId={selectedAnalysisId}
                onSelect={setSelectedAnalysisId}
              />
            </div>
          </section>

          {/* RIGHT COLUMN: Location Detail & Metrics Workspace */}
          <motion.section
            variants={isReduced ? undefined : overviewContainerVariants}
            initial={isReduced ? false : "hidden"}
            animate="visible"
            className="flex min-w-0 flex-col gap-3 lg:h-full overflow-y-auto lg:overflow-y-hidden"
          >
            {/* Page-level toolbar directly above grid */}
            <div className="flex items-center justify-between px-1 py-1 text-[13px] font-medium text-text-tertiary">
              <h1 className="sr-only">Ringkasan</h1>
              <span>{subtitle}</span>
            </div>

            {/* Upper: Location Preview Card (200-240px) */}
            <LocationPreviewCard
              selectedAnalysis={selectedAnalysis}
            />

            {/* Lower: 2x2 Bento Metric Grid */}
            <LocationMetricsBento
              selectedAnalysis={selectedAnalysis}
              overview={data}
            />
          </motion.section>
        </div>
      </main>
    </div>
  );
}
