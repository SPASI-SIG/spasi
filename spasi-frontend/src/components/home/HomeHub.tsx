"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type L from "leaflet";
import { ApiError } from "@/lib/api-client";
import { authService } from "@/services/auth.service";
import { homeService } from "@/services/home.service";
import { scanService } from "@/services/scan.service";
import type { User } from "@/types/auth";
import type { HubDataSource, HubOverview, RecentAnalysis } from "@/types/home";
import type { SpatialScanResult } from "@/types/scan";
import type { BusinessType } from "@/types/spatial";
import { BOGOR_CENTER, calculateBufferZoom } from "@/lib/geo";
import {
  DEFAULT_LAYER_VISIBILITY,
  FullMapWrapper,
  type BasemapId,
  type MapLayerVisibility,
} from "./FullMapWrapper";
import { FloatingDock, type MainPanelType } from "./FloatingDock";
import { SidePanel } from "./SidePanel";
import { RingkasanContent } from "./RingkasanContent";
import { AnalisisContent } from "./AnalisisContent";
import { AiContent } from "./AiContent";
import { RiwayatContent } from "./RiwayatContent";
import { LainnyaMenu } from "./LainnyaMenu";
import {
  loadUserPreferences,
  SettingsModal,
  type UserPreferences,
} from "./SettingsModal";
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
  const [ringkasanView, setRingkasanView] = useState<"overview" | "detail">("overview");
  const [isLainnyaOpen, setIsLainnyaOpen] = useState(false);
  const [overlayPanel, setOverlayPanel] = useState<"settings" | "about" | null>(null);

  const mapRef = useRef<L.Map | null>(null);
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null);

  const [isPickingLocation, setIsPickingLocation] = useState(false);
  const [pickedPoint, setPickedPoint] = useState<[number, number] | null>(null);
  const [pickedRadius, setPickedRadius] = useState<number>(1000);
  const [defaultSector, setDefaultSector] = useState<BusinessType>("fnb");
  const [scanResult, setScanResult] = useState<SpatialScanResult | null>(null);
  const [viewingResult, setViewingResult] = useState<SpatialScanResult | null>(null);
  const [basemap, setBasemap] = useState<BasemapId>("carto-voyager");
  const [layerVisibility, setLayerVisibility] = useState<MapLayerVisibility>(
    DEFAULT_LAYER_VISIBILITY
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  const load = useCallback(async () => {
    setIsAuthenticated(authService.isAuthenticated());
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
    const stored = loadUserPreferences();
    setDefaultSector(stored.defaultSector);
    setPickedRadius(stored.defaultRadius);
  }, []);

  const handlePreferencesChange = useCallback((prefs: UserPreferences) => {
    setDefaultSector(prefs.defaultSector);
    setPickedRadius(prefs.defaultRadius);
  }, []);

  useEffect(() => {
    if (state.status === "ready") {
      setSelectedAnalysisId((prev) => {
        if (!prev) return null;
        const exists = state.data.recent_analyses.some((a) => a.analysis_id === prev);
        return exists ? prev : null;
      });
    }
  }, [state]);

  const handleSelectFromMap = useCallback((id: string) => {
    setSelectedAnalysisId(id);
    setPickedPoint(null);
    setRingkasanView("detail");
    setActivePanel("ringkasan");
  }, []);

  const handleInspectAnalysis = useCallback(
    (id: string) => {
      setSelectedAnalysisId(id);
      setPickedPoint(null);
      setRingkasanView("detail");
      setActivePanel("ringkasan");

      if (mapRef.current && state.status === "ready") {
        const match = state.data.recent_analyses.find((a) => a.analysis_id === id);
        if (match) {
          const mapHeight = mapRef.current.getSize().y || window.innerHeight || 800;
          const targetZoom = calculateBufferZoom(
            match.coordinates[0],
            match.radius_meters,
            mapHeight
          );
          mapRef.current.flyTo(match.coordinates, targetZoom, { duration: 0.7 });
        }
      }
    },
    [state]
  );

  const handleSelectPanel = useCallback((panel: MainPanelType) => {
    setActivePanel((prev) => (prev === panel ? null : panel));
  }, []);

  const data = state.status === "ready" ? state.data : null;
  const selectedAnalysis = useMemo(
    () =>
      selectedAnalysisId
        ? data?.recent_analyses.find((a) => a.analysis_id === selectedAnalysisId) ?? null
        : null,
    [data, selectedAnalysisId]
  );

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
        classification: activeScan.classification,
        image_url: selectedAnalysis?.image_url || "/images/mock/cafe-pajajaran.jpg",
        created_at: selectedAnalysis?.created_at || new Date().toISOString(),
      };
    }
    return selectedAnalysis;
  }, [viewingResult, scanResult, selectedAnalysis]);

  const handleRecenter = useCallback(() => {
    if (!mapRef.current) return;
    const mapHeight = mapRef.current.getSize().y || window.innerHeight || 800;

    const activeScan = viewingResult ?? scanResult;
    if (activeScan) {
      const coords: [number, number] = [activeScan.center.lat, activeScan.center.lng];
      const targetZoom = calculateBufferZoom(coords[0], activeScan.radius_meters, mapHeight);
      mapRef.current.flyTo(coords, targetZoom, { duration: 0.7 });
      return;
    }

    if (isPickingLocation && pickedPoint) {
      mapRef.current.flyTo(pickedPoint, 15, { duration: 0.7 });
      return;
    }

    if (selectedAnalysis) {
      const targetZoom = calculateBufferZoom(
        selectedAnalysis.coordinates[0],
        selectedAnalysis.radius_meters,
        mapHeight
      );
      mapRef.current.flyTo(selectedAnalysis.coordinates, targetZoom, { duration: 0.7 });
      return;
    }

    if (pickedPoint) {
      mapRef.current.flyTo(pickedPoint, 14, { duration: 0.7 });
      return;
    }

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

  const handleEmptyMapClick = useCallback(() => {
    if (isPickingLocation) return;
    setActivePanel(null);
    setRingkasanView("overview");
    setSelectedAnalysisId(null);
    setViewingResult(null);
    setScanResult(null);
    setIsLainnyaOpen(false);
  }, [isPickingLocation]);

  const handleScanSuccess = useCallback(
    (result: SpatialScanResult) => {
      setScanResult(result);
      setViewingResult(result);
      setPickedPoint(null);
      void load();
      if (result.analysis_id) {
        setSelectedAnalysisId(result.analysis_id);
      }
      setActivePanel("analisis");
    },
    [load]
  );

  const handleOpenAnalysisFromSummary = useCallback(
    async (item?: RecentAnalysis) => {
      const targetItem = item ?? selectedAnalysis;
      if (targetItem) {
        setSelectedAnalysisId(targetItem.analysis_id);
        setPickedPoint(null);
        const detail = await scanService.getAnalysisDetail(targetItem.analysis_id);
        if (detail) {
          setViewingResult(detail);
          setScanResult(detail);
        } else {
          setViewingResult(null);
          setPickedPoint(targetItem.coordinates);
          setPickedRadius(targetItem.radius_meters);
        }
      } else {
        setViewingResult(null);
      }
      setActivePanel("analisis");
    },
    [selectedAnalysis]
  );

  const handleAuthAction = useCallback(async () => {
    if (isAuthenticated) {
      await authService.logout();
      setIsAuthenticated(false);
    }
    router.push("/login");
  }, [isAuthenticated, router]);

  const handleUserUpdated = useCallback((updatedUser: User) => {
    setState((prev) => {
      if (prev.status !== "ready") return prev;
      return {
        ...prev,
        data: {
          ...prev.data,
          user: updatedUser,
        },
      };
    });
  }, []);

  const handleToggleLayer = useCallback((key: keyof MapLayerVisibility) => {
    setLayerVisibility((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

  const activeScanForLayers = viewingResult ?? scanResult;

  return (
    <div className="relative h-[100dvh] w-[100vw] overflow-hidden bg-slate-100 font-sans">
      <FullMapWrapper
        items={data?.recent_analyses ?? null}
        selectedId={selectedAnalysisId}
        onSelect={handleSelectFromMap}
        onEmptyMapClick={handleEmptyMapClick}
        onMapReady={(map) => {
          mapRef.current = map;
        }}
        userLocation={userLocation}
        isPickingLocation={isPickingLocation}
        onPickLocation={handlePickLocation}
        pickedPoint={pickedPoint}
        pickedRadius={pickedRadius}
        scanResult={activeScanForLayers}
        basemap={basemap}
        layerVisibility={layerVisibility}
      />

      {state.status === "error" && (
        <div
          role="alert"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 flex items-center justify-between gap-4 rounded-2xl bg-rose-50 border border-rose-200 p-3.5 text-type-label text-rose-800 shadow-floating"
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
            setViewingResult(null);
          }
          if (panel === "ringkasan" && activePanel !== "ringkasan") {
            setRingkasanView("overview");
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
            view={ringkasanView}
            selectedAnalysis={selectedAnalysis}
            onBackToOverview={() => setRingkasanView("overview")}
            onInspectAnalysis={handleInspectAnalysis}
            onOpenAnalysis={handleOpenAnalysisFromSummary}
            onStartNewAnalysis={() => {
              setViewingResult(null);
              setActivePanel("analisis");
            }}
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
            defaultSector={defaultSector}
          />
        )}
        {activePanel === "ai" && (
          <AiContent
            selectedAnalysis={selectedAnalysis}
            scanResult={scanResult ?? viewingResult}
          />
        )}
        {activePanel === "riwayat" && (
          <RiwayatContent
            items={data?.recent_analyses ?? []}
            selectedId={selectedAnalysisId}
            onInspect={handleInspectAnalysis}
            onClose={() => setActivePanel(null)}
          />
        )}
      </SidePanel>

      <LainnyaMenu
        isOpen={isLainnyaOpen}
        isPanelOpen={activePanel !== null}
        onClose={() => setIsLainnyaOpen(false)}
        onOpenSettings={() => setOverlayPanel("settings")}
        onOpenAbout={() => setOverlayPanel("about")}
        isAuthenticated={isAuthenticated}
        onAuthAction={() => void handleAuthAction()}
      />

      <SettingsModal
        isOpen={overlayPanel === "settings"}
        onClose={() => setOverlayPanel(null)}
        user={data?.user}
        onPreferencesChange={handlePreferencesChange}
        onUserUpdated={handleUserUpdated}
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
        isPickingLocation={isPickingLocation}
        onCancelPick={() => setIsPickingLocation(false)}
        scanResult={scanResult}
        onOpenScanResults={() => {
          if (scanResult) {
            setViewingResult(scanResult);
            setActivePanel("analisis");
          }
        }}
        onDismissScan={() => {
          setScanResult(null);
          setViewingResult(null);
        }}
      />

      <MapShortcuts
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onMyLocation={handleMyLocation}
        layerVisibility={layerVisibility}
        onToggleLayer={handleToggleLayer}
        basemap={basemap}
        onBasemapChange={setBasemap}
        competitorCount={activeScanForLayers?.pois.length ?? 0}
        anchorCount={activeScanForLayers?.anchors?.all.length ?? 0}
        quadrantCount={activeScanForLayers ? 4 : 0}
      />

      <MapLegend isPanelOpen={activePanel !== null} />
    </div>
  );
}
