"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type L from "leaflet";
import { ApiError } from "@/lib/api-client";
import { homeService } from "@/services/home.service";
import type { HubDataSource, HubOverview } from "@/types/home";
import { FullMapWrapper } from "./FullMapWrapper";
import { FloatingDock, type MainPanelType } from "./FloatingDock";
import { SidePanel } from "./SidePanel";
import { RingkasanContent } from "./RingkasanContent";
import { AnalisisContent } from "./AnalisisContent";
import { AiContent } from "./AiContent";
import { RiwayatContent } from "./RiwayatContent";
import { LainnyaMenu } from "./LainnyaMenu";
import { SettingsModal } from "./SettingsModal";
import { AboutModal } from "./AboutModal";
import { StatusBar } from "./StatusBar";
import { MapShortcuts } from "./MapShortcuts";
import { MapLegend } from "./MapLegend";

type LoadState =
  | { status: "loading" }
  | { status: "ready"; data: HubOverview; source: HubDataSource }
  | { status: "error"; message: string };

export function HomeHub() {
  const router = useRouter();
  const [state, setState] = useState<LoadState>({ status: "loading" });
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string | null>(null);

  const [activePanel, setActivePanel] = useState<MainPanelType | null>(null);
  const [isLainnyaOpen, setIsLainnyaOpen] = useState(false);
  const [overlayPanel, setOverlayPanel] = useState<"settings" | "about" | null>(null);

  const mapRef = useRef<L.Map | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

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
  }, []);

  const handleSelectPanel = useCallback((panel: MainPanelType) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  }, []);

  const data = state.status === "ready" ? state.data : null;
  const selectedAnalysis = useMemo(
    () =>
      data?.recent_analyses.find((a) => a.analysis_id === selectedAnalysisId) ??
      data?.recent_analyses[0] ??
      null,
    [data, selectedAnalysisId]
  );

  const handleRecenter = useCallback(() => {
    if (!mapRef.current) return;
    const coords: [number, number] = selectedAnalysis?.coordinates ?? [-6.5971, 106.806];
    mapRef.current.flyTo(coords, 14, { duration: 0.7 });
  }, [selectedAnalysis]);

  const handleZoomIn = useCallback(() => {
    mapRef.current?.zoomIn();
  }, []);

  const handleZoomOut = useCallback(() => {
    mapRef.current?.zoomOut();
  }, []);

  const handleMyLocation = useCallback(() => {
    if (!navigator.geolocation) {
      handleRecenter();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        setUserLocation(coords);
        if (mapRef.current) {
          mapRef.current.flyTo(coords, 15, { duration: 0.8 });
        }
      },
      () => {
        handleRecenter();
      },
      { timeout: 8000 }
    );
  }, [handleRecenter]);

  return (
    <div className="relative h-[100dvh] w-[100vw] overflow-hidden bg-slate-100 font-sans">
      <FullMapWrapper
        items={data?.recent_analyses ?? null}
        selectedId={selectedAnalysisId}
        onSelect={handleSelect}
        onMapReady={(map) => {
          mapRef.current = map;
        }}
        userLocation={userLocation}
      />

      {state.status === "error" && (
        <div
          role="alert"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center justify-between gap-4 rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-xs text-rose-800 shadow-floating"
        >
          <span>{state.message}</span>
          <button
            type="button"
            onClick={() => {
              setState({ status: "loading" });
              void load();
            }}
            className="rounded-xl bg-rose-600 px-3 py-1 font-semibold text-white hover:bg-rose-700 active:scale-[0.97] transition-[background-color,transform] duration-150"
          >
            Coba lagi
          </button>
        </div>
      )}

      <FloatingDock
        activePanel={activePanel}
        onSelectPanel={handleSelectPanel}
        onToggleLainnya={() => setIsLainnyaOpen((prev) => !prev)}
        isLainnyaOpen={isLainnyaOpen}
      />

      <SidePanel activePanel={activePanel} onClose={() => setActivePanel(null)}>
        {activePanel === "ringkasan" && (
          <RingkasanContent
            overview={data}
            selectedAnalysis={selectedAnalysis}
            selectedAnalysisId={selectedAnalysisId}
            onSelect={handleSelect}
            onOpenAnalysis={() => setActivePanel("analisis")}
            onOpenAi={() => setActivePanel("ai")}
            onClose={() => setActivePanel(null)}
          />
        )}
        {activePanel === "analisis" && <AnalisisContent onClose={() => setActivePanel(null)} />}
        {activePanel === "ai" && <AiContent selectedAnalysis={selectedAnalysis} />}
        {activePanel === "riwayat" && <RiwayatContent onClose={() => setActivePanel(null)} />}
      </SidePanel>

      <LainnyaMenu
        isOpen={isLainnyaOpen}
        isPanelOpen={activePanel !== null}
        onClose={() => setIsLainnyaOpen(false)}
        onOpenSettings={() => setOverlayPanel("settings")}
        onOpenAbout={() => setOverlayPanel("about")}
      />

      <SettingsModal
        isOpen={overlayPanel === "settings"}
        onClose={() => setOverlayPanel(null)}
        user={data?.user}
        onSavedAnalysesClick={() => {
          setOverlayPanel(null);
          setActivePanel("riwayat");
        }}
      />

      <AboutModal
        isOpen={overlayPanel === "about"}
        onClose={() => setOverlayPanel(null)}
      />

      <StatusBar
        selectedItem={selectedAnalysis}
        onRecenter={handleRecenter}
      />

      <MapShortcuts
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onMyLocation={handleMyLocation}
      />

      <MapLegend />
    </div>
  );
}
