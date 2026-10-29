"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type L from "leaflet";
import { ApiError } from "@/lib/api-client";
import { homeService } from "@/services/home.service";
import { scanService } from "@/services/scan.service";
import type { HubDataSource, HubOverview, RecentAnalysis } from "@/types/home";
import type { SpatialScanResult } from "@/types/scan";
import { BOGOR_CENTER, calculateBufferZoom, isNearBogor } from "@/lib/geo";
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

  // Scan & Pick Location States
  const [isPickingLocation, setIsPickingLocation] = useState(false);
  const [pickedPoint, setPickedPoint] = useState<[number, number] | null>(null);
  const [pickedRadius, setPickedRadius] = useState<number>(1000);
  const [scanResult, setScanResult] = useState<SpatialScanResult | null>(null);
  const [viewingResult, setViewingResult] = useState<SpatialScanResult | null>(null);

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
        if (exists) return prev;
        // Utamakan item yang berada di wilayah Bogor jika ada
        const bogorItem = state.data.recent_analyses.find((a) =>
          isNearBogor(a.coordinates[0], a.coordinates[1])
        );
        return bogorItem ? bogorItem.analysis_id : state.data.recent_analyses[0].analysis_id;
      });
    }
  }, [state]);

  const handleSelect = useCallback((id: string) => {
    setSelectedAnalysisId(id);
    // Hapus pickedPoint lama agar tidak membajak fokus peta
    setPickedPoint(null);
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

  // Status Bar aktif: jika sedang melihat hasil scan kuadran, tampilkan metadata scan tersebut
  const activeStatusBarItem = useMemo<RecentAnalysis | null>(() => {
    const activeScan = viewingResult ?? scanResult;
    if (activeScan) {
      return {
        analysis_id: activeScan.analysis_id ?? (selectedAnalysis?.analysis_id || "anls-current"),
        title: activeScan.title ?? selectedAnalysis?.title ?? `Analisis ${activeScan.sector.toUpperCase()}`,
        address: selectedAnalysis?.address ?? `Kota Bogor (${activeScan.center.lat.toFixed(4)}, ${activeScan.center.lng.toFixed(4)})`,
        business_type: activeScan.sector,
        coordinates: [activeScan.center.lat, activeScan.center.lng],
        radius_meters: activeScan.radius_meters,
        score: activeScan.score,
        classification: activeScan.classification as any,
        image_url: selectedAnalysis?.image_url || "/images/mock/cafe-pajajaran.jpg",
        created_at: selectedAnalysis?.created_at || new Date().toISOString(),
      };
    }
    return selectedAnalysis;
  }, [viewingResult, scanResult, selectedAnalysis]);

  const handleRecenter = useCallback(() => {
    if (!mapRef.current) return;
    const mapHeight = mapRef.current.getSize().y || window.innerHeight || 800;

    // Prioritas 1: Jika sedang melihat hasil scan 4 kuadran
    const activeScan = viewingResult ?? scanResult;
    if (activeScan) {
      const coords: [number, number] = [activeScan.center.lat, activeScan.center.lng];
      const targetZoom = calculateBufferZoom(coords[0], activeScan.radius_meters, mapHeight);
      mapRef.current.flyTo(coords, targetZoom, { duration: 0.7 });
      return;
    }

    // Prioritas 2: Jika sedang dalam mode picking lokasi baru
    if (isPickingLocation && pickedPoint) {
      mapRef.current.flyTo(pickedPoint, 15, { duration: 0.7 });
      return;
    }

    // Prioritas 3: Item analisis aktif (dari StatusBar atau yang diklik di list)
    if (selectedAnalysis) {
      const targetZoom = calculateBufferZoom(
        selectedAnalysis.coordinates[0],
        selectedAnalysis.radius_meters,
        mapHeight
      );
      mapRef.current.flyTo(selectedAnalysis.coordinates, targetZoom, { duration: 0.7 });
      return;
    }

    // Prioritas 4: Titik yang baru saja di-pick
    if (pickedPoint) {
      mapRef.current.flyTo(pickedPoint, 14, { duration: 0.7 });
      return;
    }

    // Fallback: Pusat Kota Bogor
    mapRef.current.flyTo(BOGOR_CENTER, 13, { duration: 0.7 });
  }, [viewingResult, scanResult, isPickingLocation, pickedPoint, selectedAnalysis]);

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

  const handlePickLocation = useCallback((lat: number, lng: number) => {
    setPickedPoint([lat, lng]);
    setIsPickingLocation(false);
  }, []);

  const handleScanSuccess = useCallback(
    (result: SpatialScanResult) => {
      setScanResult(result);
      setViewingResult(result);
      setPickedPoint(null); // Bersihkan titik picking lama
      void load();
      if (result.analysis_id) {
        setSelectedAnalysisId(result.analysis_id);
      }
      setActivePanel("analisis");
    },
    [load]
  );

  // Fungsi saat user klik "Buka di Ruang Analisis" dari tab Ringkasan
  const handleOpenAnalysisFromSummary = useCallback(
    async (item?: RecentAnalysis) => {
      const targetItem = item ?? selectedAnalysis;
      if (targetItem) {
        setSelectedAnalysisId(targetItem.analysis_id);
        setPickedPoint(null); // Bersihkan titik picking lama
        // Ambil detail riwayat scan 4 kuadran dari backend
        const detail = await scanService.getAnalysisDetail(targetItem.analysis_id);
        if (detail) {
          setViewingResult(detail);
          setScanResult(detail);
        } else {
          setViewingResult(null);
        }
      } else {
        setViewingResult(null);
      }
      setActivePanel("analisis");
    },
    [selectedAnalysis]
  );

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
        isPickingLocation={isPickingLocation}
        onPickLocation={handlePickLocation}
        pickedPoint={pickedPoint}
        pickedRadius={pickedRadius}
        scanResult={viewingResult ?? scanResult}
      />

      {/* Banner mode picking pin di peta */}
      {isPickingLocation && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-slate-900/95 backdrop-blur-md text-white px-5 py-2.5 rounded-full shadow-2xl border border-white/20 text-[13px] animate-pulse">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
          <span>Klik lokasi mana saja di peta Kota Bogor untuk menentukan titik analisis</span>
          <button
            type="button"
            onClick={() => setIsPickingLocation(false)}
            className="ml-2 text-slate-400 hover:text-white underline text-xs"
          >
            Batal
          </button>
        </div>
      )}

      {/* Banner notifikasi hasil scan di peta */}
      {scanResult && !isPickingLocation && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-4 bg-white/95 backdrop-blur-md px-5 py-3 rounded-2xl shadow-xl border border-slate-200 text-slate-800 text-xs">
          <div className="flex items-center gap-2">
            <span className="flex h-3 w-3 rounded-full bg-blue-600 animate-ping"></span>
            <span className="font-bold text-[13px] text-blue-600">Scan 4 Kuadran Berhasil:</span>
          </div>
          <div className="flex gap-2">
            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold border border-blue-100">
              NE: {scanResult.quadrants.NE.raw_count}
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-bold border border-emerald-100">
              NW: {scanResult.quadrants.NW.raw_count}
            </span>
            <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-bold border border-amber-100">
              SW: {scanResult.quadrants.SW.raw_count}
            </span>
            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-bold border border-purple-100">
              SE: {scanResult.quadrants.SE.raw_count}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setViewingResult(scanResult);
              setActivePanel("analisis");
            }}
            className="font-bold text-blue-600 hover:underline"
          >
            Lihat Daftar {scanResult.total_unique_points} Bisnis →
          </button>
          <button
            type="button"
            onClick={() => {
              setScanResult(null);
              setViewingResult(null);
            }}
            className="text-slate-400 hover:text-slate-700 font-bold text-sm ml-1"
          >
            ✕
          </button>
        </div>
      )}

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
        onSelectPanel={(panel) => {
          if (panel === "analisis" && activePanel !== "analisis") {
            // Ketika user sengaja mengklik dock "Analisis", default ke mode searching/scan baru
            setViewingResult(null);
          }
          handleSelectPanel(panel);
        }}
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
            onOpenAnalysis={handleOpenAnalysisFromSummary}
            onOpenAi={() => setActivePanel("ai")}
            onClose={() => setActivePanel(null)}
          />
        )}
        {activePanel === "analisis" && (
          <AnalisisContent
            onClose={() => setActivePanel(null)}
            isPickingLocation={isPickingLocation}
            onTogglePickLocation={() => setIsPickingLocation((prev) => !prev)}
            pickedPoint={pickedPoint}
            radius={pickedRadius}
            onRadiusChange={setPickedRadius}
            onScanSuccess={handleScanSuccess}
            viewingResult={viewingResult}
            onBackToSearch={() => setViewingResult(null)}
          />
        )}
        {activePanel === "ai" && (
          <AiContent
            selectedAnalysis={selectedAnalysis}
            scanResult={scanResult ?? viewingResult}
          />
        )}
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
        selectedItem={activeStatusBarItem}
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
