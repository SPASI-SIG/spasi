"use client";

import { useEffect, useRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import L from "leaflet";
import { Crosshair, MapPin, Minus, Plus } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import type { RecentAnalysis } from "@/types/home";
import { ScoreMarker } from "@/components/ui/score-marker";
import { MapLegend } from "./MapLegend";

export const CARTO_API_KEY =
  process.env.NEXT_PUBLIC_CARTO_API_KEY ?? "cb1_4n9g_1_45fdd3ddc004a3d8acdd2000";

interface HubMiniMapProps {
  items: RecentAnalysis[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  bottomPadding?: number;
}

function getAccentColor(): string {
  if (typeof window === "undefined") return "rgb(37, 99, 235)";
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  if (!raw) return "rgb(37, 99, 235)";
  return raw.includes(" ") ? `rgb(${raw.split(/\s+/).join(", ")})` : raw;
}

function calculateBufferZoom(lat: number, radiusMeters: number, mapHeight: number): number {
  if (radiusMeters <= 0 || mapHeight <= 0) return 13;
  const metersPerPixelEquator = 156543.03392;
  const metersPerPixelLat = metersPerPixelEquator * Math.cos((lat * Math.PI) / 180);
  const targetRatio = 0.30;
  const targetVal = (targetRatio * mapHeight * metersPerPixelLat) / (2 * radiusMeters);
  const zoom = Math.log2(targetVal);
  return Math.min(16, Math.max(12, Math.round(zoom)));
}

function createPinIcon(item: RecentAnalysis, isSelected: boolean) {
  const html = renderToStaticMarkup(
    <ScoreMarker
      score={item.score}
      classification={item.classification}
      title={item.title}
      variant={isSelected ? "callout" : "compact"}
    />
  );

  if (isSelected) {
    const width = 280;
    const height = 104;
    return L.divIcon({
      className: "custom-map-pin-active !bg-transparent !border-0",
      iconSize: [width, height],
      iconAnchor: [width / 2, height - 6],
      html,
    });
  }

  return L.divIcon({
    className: "custom-map-pin !bg-transparent !border-0",
    iconSize: [64, 40],
    iconAnchor: [32, 20],
    html,
  });
}

export default function HubMiniMap({
  items,
  selectedId,
  onSelect,
  bottomPadding = 0,
}: HubMiniMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const radiusCircleRef = useRef<L.Circle | null>(null);

  const activeId = selectedId ?? items[0]?.analysis_id ?? null;
  const selectedItem = items.find((i) => i.analysis_id === activeId) ?? items[0] ?? null;

  const shouldReduceMotion = useReducedMotion();
  const isReduced = Boolean(shouldReduceMotion);

  const handleFitBounds = () => {
    if (!mapInstanceRef.current || items.length === 0) return;
    const bounds = L.latLngBounds(items.map((i) => i.coordinates));
    if (bounds.isValid()) {
      mapInstanceRef.current.fitBounds(bounds.pad(0.25), {
        paddingTopLeft: [80, 80],
        paddingBottomRight: [80, 80 + bottomPadding],
        maxZoom: 13,
        animate: !isReduced,
        duration: isReduced ? 0 : 0.45,
      });
    }
  };

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const defaultCenter: [number, number] =
        items.length > 0 ? items[0].coordinates : [-6.5971, 106.806];

      const map = L.map(mapContainerRef.current, {
        center: defaultCenter,
        zoom: 13,
        scrollWheelZoom: false,
        zoomControl: false,
        attributionControl: false,
      });

      // 1. Base layer: CARTO Voyager nolabels
      L.tileLayer(
        `https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png?key=${CARTO_API_KEY}`,
        {
          maxZoom: 19,
        }
      ).addTo(map);

      // 2. Labels pane with CSS filter toward text-tertiary and below markerPane (zIndex 350)
      if (!map.getPane("labelsPane")) {
        const labelsPane = map.createPane("labelsPane");
        labelsPane.style.zIndex = "350";
        labelsPane.style.pointerEvents = "none";
        labelsPane.style.fontSize = "12px";
        labelsPane.style.filter = "contrast(90%) opacity(0.9)";
      }

      // 3. Overlay labels layer (minZoom: 11) - major roads and city labels only
      L.tileLayer(
        `https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png?key=${CARTO_API_KEY}`,
        {
          pane: "labelsPane",
          maxZoom: 19,
          minZoom: 11,
        }
      ).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Clear old markers
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    if (items.length === 0) {
      if (radiusCircleRef.current) {
        radiusCircleRef.current.remove();
        radiusCircleRef.current = null;
      }
      return;
    }

    const bounds = L.latLngBounds([]);

    items.forEach((item) => {
      const isSelected = item.analysis_id === activeId;
      const icon = createPinIcon(item, isSelected);

      const marker = L.marker(item.coordinates, { icon }).addTo(map);
      marker.on("click", () => {
        onSelect(item.analysis_id);
      });

      markersRef.current.set(item.analysis_id, marker);
      bounds.extend(item.coordinates);
    });

    if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.25), {
        paddingTopLeft: [80, 80],
        paddingBottomRight: [80, 80 + bottomPadding],
        maxZoom: 13,
      });
    }
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps

  // Update marker icons, catchment radius circle, camera when activeId changes
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    items.forEach((item) => {
      const marker = markersRef.current.get(item.analysis_id);
      if (marker) {
        const isSelected = item.analysis_id === activeId;
        marker.setIcon(createPinIcon(item, isSelected));
        if (isSelected) {
          marker.setZIndexOffset(1000);
        } else {
          marker.setZIndexOffset(0);
        }
      }
    });

    if (radiusCircleRef.current) {
      radiusCircleRef.current.remove();
      radiusCircleRef.current = null;
    }

    if (selectedItem) {
      const accentColor = getAccentColor();
      // Solid accent buffer circle (1.5px solid border, 12% fill)
      radiusCircleRef.current = L.circle(selectedItem.coordinates, {
        radius: selectedItem.radius_meters,
        color: accentColor,
        weight: 1.5,
        fillColor: accentColor,
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(map);

      const mapHeight = map.getSize().y || 600;
      const targetZoom = calculateBufferZoom(
        selectedItem.coordinates[0],
        selectedItem.radius_meters,
        mapHeight
      );

      let targetCenter = selectedItem.coordinates;
      if (bottomPadding > 0) {
        const point = map.project(selectedItem.coordinates, targetZoom);
        const offsetPoint = new L.Point(point.x, point.y + bottomPadding / 3);
        const offsetLatLng = map.unproject(offsetPoint, targetZoom);
        targetCenter = [offsetLatLng.lat, offsetLatLng.lng];
      }

      map.flyTo(targetCenter, targetZoom, { duration: isReduced ? 0 : 0.7 });
    }
  }, [activeId, items, selectedItem, isReduced, bottomPadding]);

  // Keep Leaflet tile layout stable when flex container resizes
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      mapInstanceRef.current?.invalidateSize();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (radiusCircleRef.current) {
        radiusCircleRef.current.remove();
        radiusCircleRef.current = null;
      }
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-card bg-surface shadow-sm">
      {/* 1. Map Viewport */}
      <div className="absolute inset-0 z-0 h-full w-full">
        <div
          ref={mapContainerRef}
          className="h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        />
      </div>

      {/* 2. Floating Top Command Bar (MOSS GIS Style with subtle blue tint for contrast) */}
      {selectedItem && (
        <div
          data-testid="map-command-bar"
          className="pointer-events-auto absolute top-4 left-4 right-20 z-20 flex h-[46px] items-center justify-between gap-3 rounded-2xl border border-blue-200/75 bg-blue-50/90 px-4 py-2.5 shadow-floating backdrop-blur-md"
        >
          {/* Left: Active Location Chip + Telemetry */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 border border-blue-200/80 shadow-2xs">
              <MapPin className="h-3.5 w-3.5 text-blue-600 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[140px] sm:max-w-[200px]">
                {selectedItem.title.split("—")[0].trim()}
              </span>
            </div>

            <div className="h-4 w-px bg-blue-200/80 shrink-0" aria-hidden="true" />

            {/* Middle: Buffer Radius + Iosevka Coordinates */}
            <div className="flex items-center gap-2.5 text-xs text-slate-700 font-medium truncate">
              <span className="shrink-0 text-slate-700">
                Buffer: <span className="font-semibold text-slate-900">{selectedItem.radius_meters.toLocaleString("id-ID")}m</span>
              </span>

              <div className="h-3 w-px bg-blue-200/80 shrink-0 hidden sm:block" aria-hidden="true" />

              <span className="font-mono tabular-nums text-slate-600 text-[11px] truncate hidden sm:inline">
                LAT {selectedItem.coordinates[0].toFixed(4)} · LNG {selectedItem.coordinates[1].toFixed(4)}
              </span>
            </div>
          </div>

          {/* Right: Validation Status + Recenter Map Button */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 border border-emerald-200/50">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span>Analisis Valid</span>
            </span>

            <button
              type="button"
              onClick={handleFitBounds}
              className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-blue-200/80 bg-white/95 px-2.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-white hover:text-blue-600 active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              title="Pusatkan peta ke seluruh pin"
              aria-label="Pusatkan peta"
            >
              <Crosshair className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
              <span className="hidden lg:inline">Pusatkan</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. Floating Map Legend (bottom-right) */}
      <MapLegend />

      {/* 4. Top-Right Floating Zoom Controls (with subtle blue tint) */}
      <div className="pointer-events-auto absolute right-4 top-4 z-20 flex flex-col items-center gap-2">
        <div className="flex flex-col rounded-2xl border border-blue-200/75 bg-blue-50/90 backdrop-blur-md shadow-floating overflow-hidden">
          <button
            type="button"
            onClick={() => mapInstanceRef.current?.zoomIn()}
            className="flex min-h-[40px] min-w-[40px] h-10 w-10 items-center justify-center text-slate-700 hover:text-blue-600 hover:bg-blue-100/50 active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label="Perbesar peta"
            title="Perbesar peta"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
          <div className="h-px w-full bg-blue-200/80" aria-hidden="true" />
          <button
            type="button"
            onClick={() => mapInstanceRef.current?.zoomOut()}
            className="flex min-h-[40px] min-w-[40px] h-10 w-10 items-center justify-center text-slate-700 hover:text-blue-600 hover:bg-blue-100/50 active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            aria-label="Perkecil peta"
            title="Perkecil peta"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
