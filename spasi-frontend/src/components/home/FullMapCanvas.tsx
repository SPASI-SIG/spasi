"use client";

import { useEffect, useRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import L from "leaflet";
import { useReducedMotion } from "framer-motion";
import type { RecentAnalysis } from "@/types/home";
import { ScoreMarker } from "@/components/ui/score-marker";

export const CARTO_API_KEY =
  process.env.NEXT_PUBLIC_CARTO_API_KEY ?? "cb1_4n9g_1_45fdd3ddc004a3d8acdd2000";

export interface FullMapCanvasProps {
  items: RecentAnalysis[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMapReady?: (map: L.Map) => void;
  userLocation?: [number, number] | null;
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
  const targetRatio = 0.35;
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

export default function FullMapCanvas({
  items,
  selectedId,
  onSelect,
  onMapReady,
  userLocation,
}: FullMapCanvasProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const prevActiveIdRef = useRef<string | null>(null);

  const activeId = selectedId ?? items[0]?.analysis_id ?? null;
  const selectedItem = items.find((i) => i.analysis_id === activeId) ?? items[0] ?? null;

  const shouldReduceMotion = useReducedMotion();
  const isReduced = Boolean(shouldReduceMotion);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const defaultCenter: [number, number] =
        items.length > 0 ? items[0].coordinates : [-6.5971, 106.806];

      const map = L.map(mapContainerRef.current, {
        center: defaultCenter,
        zoom: 13,
        scrollWheelZoom: true,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer(
        `https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png?key=${CARTO_API_KEY}`,
        {
          maxZoom: 19,
        }
      ).addTo(map);

      if (!map.getPane("labelsPane")) {
        const labelsPane = map.createPane("labelsPane");
        labelsPane.style.zIndex = "350";
        labelsPane.style.pointerEvents = "none";
        labelsPane.style.fontSize = "12px";
        labelsPane.style.filter = "contrast(90%) opacity(0.9)";
      }

      L.tileLayer(
        `https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png?key=${CARTO_API_KEY}`,
        {
          pane: "labelsPane",
          maxZoom: 19,
          minZoom: 11,
        }
      ).addTo(map);

      mapInstanceRef.current = map;
      onMapReady?.(map);
    }

    const map = mapInstanceRef.current;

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

      const marker = L.marker(item.coordinates, {
        icon,
        zIndexOffset: isSelected ? 1000 : 0,
      }).addTo(map);
      marker.on("click", () => {
        onSelect(item.analysis_id);
      });

      markersRef.current.set(item.analysis_id, marker);
      bounds.extend(item.coordinates);
    });

    prevActiveIdRef.current = activeId;

    if (bounds.isValid() && !activeId) {
      map.fitBounds(bounds.pad(0.2), {
        paddingTopLeft: [100, 100],
        paddingBottomRight: [100, 100],
        maxZoom: 14,
      });
    }
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    const prevId = prevActiveIdRef.current;
    if (prevId !== activeId) {
      if (prevId) {
        const prevItem = items.find((i) => i.analysis_id === prevId);
        const prevMarker = markersRef.current.get(prevId);
        if (prevItem && prevMarker) {
          prevMarker.setIcon(createPinIcon(prevItem, false));
          prevMarker.setZIndexOffset(0);
        }
      }
      if (activeId) {
        const currentItem = items.find((i) => i.analysis_id === activeId);
        const currentMarker = markersRef.current.get(activeId);
        if (currentItem && currentMarker) {
          currentMarker.setIcon(createPinIcon(currentItem, true));
          currentMarker.setZIndexOffset(1000);
        }
      }
      prevActiveIdRef.current = activeId;
    }

    if (radiusCircleRef.current) {
      radiusCircleRef.current.remove();
      radiusCircleRef.current = null;
    }

    if (selectedItem) {
      const accentColor = getAccentColor();
      radiusCircleRef.current = L.circle(selectedItem.coordinates, {
        radius: selectedItem.radius_meters,
        color: accentColor,
        weight: 1.5,
        fillColor: accentColor,
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(map);

      const mapHeight = map.getSize().y || window.innerHeight || 800;
      const targetZoom = calculateBufferZoom(
        selectedItem.coordinates[0],
        selectedItem.radius_meters,
        mapHeight
      );

      map.flyTo(selectedItem.coordinates, targetZoom, {
        duration: isReduced ? 0 : 0.7,
      });
    }
  }, [activeId, items, selectedItem, isReduced]);

  useEffect(() => {
    if (!mapInstanceRef.current) return;
    const map = mapInstanceRef.current;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      const userIcon = L.divIcon({
        className: "!bg-transparent !border-0",
        iconSize: [24, 24],
        iconAnchor: [12, 12],
        html: `
          <div class="relative flex h-6 w-6 items-center justify-center pointer-events-none select-none">
            <span class="user-location-pulse-dot absolute h-5 w-5 rounded-full bg-blue-500"></span>
            <span class="relative h-3.5 w-3.5 rounded-full bg-blue-600 ring-2 ring-white shadow-md"></span>
          </div>
        `,
      });

      userMarkerRef.current = L.marker(userLocation, {
        icon: userIcon,
        zIndexOffset: 1500,
        interactive: false,
      }).addTo(map);
    }
  }, [userLocation]);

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

  useEffect(() => {
    return () => {
      if (userMarkerRef.current) {
        userMarkerRef.current.remove();
        userMarkerRef.current = null;
      }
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
    <div
      ref={mapContainerRef}
      className="fixed inset-0 h-[100dvh] w-[100vw] z-0 focus-visible:outline-none"
      tabIndex={-1}
      aria-label="Peta Spasial SPASI"
    />
  );
}
