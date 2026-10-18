"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import { Crosshair } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { FEASIBILITY_PALETTE } from "@/lib/feasibility";
import type { RecentAnalysis } from "@/types/home";
import type { FeasibilityClassification } from "@/types/spatial";

export const CARTO_API_KEY =
  process.env.NEXT_PUBLIC_CARTO_API_KEY ?? "cb1_4n9g_1_45fdd3ddc004a3d8acdd2000";

interface HubMiniMapProps {
  items: RecentAnalysis[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  bottomPadding?: number;
}

function createPinIcon(
  item: RecentAnalysis,
  isSelected: boolean
) {
  const palette = FEASIBILITY_PALETTE[item.classification] ?? FEASIBILITY_PALETTE["Layak"];
  const scoreFormatted = item.score.toFixed(1);
  const shortTitle = item.title.split("—")[0].trim();

  if (isSelected) {
    // Unified selected marker callout element at the coordinates (no duplicate popup)
    return L.divIcon({
      className: "custom-map-pin-active",
      iconSize: [260, 40],
      iconAnchor: [130, 40],
      html: `
        <div style="height: 40px; display: flex; align-items: center; justify-content: center;">
          <div data-testid="mini-hud-pill" class="mini-hud-pill relative flex items-center gap-2 rounded-full bg-text-primary px-3.5 py-1.5 text-white shadow-hud border border-white/20 cursor-pointer select-none">
            <span style="height: 7px; width: 7px; border-radius: 9999px; background: ${palette.dot}; display: inline-block; flex-shrink: 0;"></span>
            <span class="font-semibold text-[13px] text-white max-w-[110px] truncate" title="${item.title}">${shortTitle}</span>
            <span class="text-white/40 text-[13px] leading-none">·</span>
            <span class="font-semibold text-[13px] tabular-nums text-white">${scoreFormatted}<span class="text-[13px] text-white/60 font-normal">/100</span></span>
            <span class="text-white/40 text-[13px] leading-none">·</span>
            <span class="text-[13px] font-semibold px-2 py-0.5 rounded-full ${palette.badge}">${item.classification}</span>
            <div class="absolute -bottom-1 left-1/2 -translate-x-1/2 h-2 w-2 rotate-45 bg-text-primary border-r border-b border-white/20 pointer-events-none"></div>
          </div>
        </div>
      `,
    });
  }

  // Inactive unselected marker pill
  return L.divIcon({
    className: "custom-map-pin",
    iconSize: [64, 40],
    iconAnchor: [32, 20],
    html: `
      <div style="height: 40px; width: 64px; display: flex; align-items: center; justify-content: center;">
        <div style="
          background: #FFFFFF;
          border: 1px solid #E4E7EC;
          color: #101828;
          box-shadow: 0 1px 3px rgba(16, 24, 40, 0.08);
          border-radius: 9999px;
          padding: 3px 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 5px;
          font-family: inherit;
          font-size: 13px;
          font-weight: 600;
          cursor: pointer;
        ">
          <span style="height: 6px; width: 6px; border-radius: 9999px; background: ${palette.dot}; display: inline-block; flex-shrink: 0;"></span>
          <span style="font-variant-numeric: tabular-nums;">${scoreFormatted}</span>
        </div>
      </div>
    `,
  });
}

export default function HubMiniMap({ items, selectedId, onSelect, bottomPadding = 0 }: HubMiniMapProps) {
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

      // CartoDB Positron: neutral clean map with CARTO API key
      L.tileLayer(
        `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?key=${CARTO_API_KEY}`,
        {
          maxZoom: 19,
        }
      ).addTo(map);

      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;

    // Bersihkan marker lama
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
        paddingTopLeft: [48, 48],
        paddingBottomRight: [48, 88],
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
      // Solid accent buffer circle (1.5px solid border, 12% fill)
      radiusCircleRef.current = L.circle(selectedItem.coordinates, {
        radius: selectedItem.radius_meters,
        color: "#2563EB",
        weight: 1.5,
        fillColor: "#2563EB",
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(map);

      map.flyTo(selectedItem.coordinates, 13, { duration: isReduced ? 0 : 0.5 });
    }
  }, [activeId, items, selectedItem, isReduced]);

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
    <div className="relative h-full w-full overflow-hidden rounded-2xl border border-border bg-canvas shadow-sm">
      {/* 1. Map Viewport */}
      <div className="absolute inset-0 z-0 h-full w-full">
        <div ref={mapContainerRef} className="h-full w-full" />
      </div>

      {/* 2. Top-Right Fit Bounds 40x40 Control */}
      <button
        type="button"
        onClick={handleFitBounds}
        className="pointer-events-auto absolute right-4 top-4 z-20 flex h-[40px] w-[40px] items-center justify-center rounded-xl border border-border bg-surface text-text-secondary shadow-sm transition-colors duration-150 hover:text-accent hover:bg-canvas active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        title="Pusatkan seluruh pin"
        aria-label="Pusatkan seluruh pin"
      >
        <Crosshair className="h-4 w-4" />
      </button>
    </div>
  );
}
