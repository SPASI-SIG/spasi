"use client";

import { useEffect, useRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import L from "leaflet";
import { useReducedMotion } from "framer-motion";
import type { RecentAnalysis } from "@/types/home";
import type { AnchorItem, ScannedPoi, SpatialScanResult } from "@/types/scan";
import { ScoreMarker } from "@/components/ui/score-marker";
import { BOGOR_CENTER, calculateBufferZoom, isNearBogor } from "@/lib/geo";

export const CARTO_API_KEY =
  process.env.NEXT_PUBLIC_CARTO_API_KEY ?? "cb1_4n9g_1_45fdd3ddc004a3d8acdd2000";

export interface FullMapCanvasProps {
  items: RecentAnalysis[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMapReady?: (map: L.Map) => void;
  userLocation?: [number, number] | null;
  // Scan mode props
  isPickingLocation?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
  pickedPoint?: [number, number] | null;
  pickedRadius?: number;
  scanResult?: SpatialScanResult | null;
}

const QUADRANT_COLORS = {
  NE: "#3b82f6", // Blue
  NW: "#10b981", // Emerald
  SW: "#f59e0b", // Amber
  SE: "#8b5cf6", // Purple
};

function getAccentColor(): string {
  if (typeof window === "undefined") return "rgb(37, 99, 235)";
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  if (!raw) return "rgb(37, 99, 235)";
  return raw.includes(" ") ? `rgb(${raw.split(/\s+/).join(", ")})` : raw;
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

function createPoiIcon(poi: ScannedPoi) {
  const color = QUADRANT_COLORS[poi.quadrant] || "#3b82f6";
  const ratingText = poi.rating ? poi.rating.toFixed(1) : "";

  return L.divIcon({
    className: "!bg-transparent !border-0",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `
      <div style="background-color: ${color};" class="relative flex items-center justify-center w-7 h-7 rounded-full text-white shadow-lg border-2 border-white text-[10px] font-bold cursor-pointer hover:scale-125 transition-transform duration-150">
        ${ratingText ? `<span>${ratingText}</span>` : `<span class="w-2 h-2 rounded-full bg-white"></span>`}
      </div>
    `,
  });
}

const ANCHOR_CONFIG: Record<
  string,
  { bg: string; icon: string; label: string; ring: string }
> = {
  education: {
    bg: "#4f46e5",
    icon: "🎓",
    label: "Pendidikan",
    ring: "ring-indigo-300",
  },
  mall: {
    bg: "#d97706",
    icon: "🏬",
    label: "Pusat Belanja",
    ring: "ring-amber-300",
  },
  transit: {
    bg: "#059669",
    icon: "🚆",
    label: "Transportasi",
    ring: "ring-emerald-300",
  },
};

function createAnchorIcon(anchor: AnchorItem) {
  const cfg = ANCHOR_CONFIG[anchor.category] || {
    bg: "#475569",
    icon: "📍",
    label: "Fasilitas",
    ring: "ring-slate-300",
  };

  return L.divIcon({
    className: "!bg-transparent !border-0",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `
      <div style="background-color: ${cfg.bg};" class="relative flex items-center justify-center w-8 h-8 rounded-full text-white shadow-xl border-2 border-white text-[14px] cursor-pointer hover:scale-125 transition-transform duration-150 ring-2 ${cfg.ring}">
        <span>${cfg.icon}</span>
      </div>
    `,
  });
}

export default function FullMapCanvas({
  items,
  selectedId,
  onSelect,
  onMapReady,
  userLocation,
  isPickingLocation = false,
  onPickLocation,
  pickedPoint,
  pickedRadius = 1000,
  scanResult,
}: FullMapCanvasProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const poiMarkersRef = useRef<L.Marker[]>([]);
  const anchorMarkersRef = useRef<L.Marker[]>([]);
  const quadrantLayersRef = useRef<L.Layer[]>([]);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const pickedMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const prevActiveIdRef = useRef<string | null>(null);

  const activeId = selectedId ?? items[0]?.analysis_id ?? null;
  const selectedItem = items.find((i) => i.analysis_id === activeId) ?? items[0] ?? null;

  const shouldReduceMotion = useReducedMotion();
  const isReduced = Boolean(shouldReduceMotion);

  // Inisialisasi Peta Leaflet
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      let defaultCenter: [number, number] = BOGOR_CENTER;
      if (items.length > 0) {
        const [cLat, cLng] = items[0].coordinates;
        if (isNearBogor(cLat, cLng)) {
          defaultCenter = items[0].coordinates;
        }
      }

      const map = L.map(mapContainerRef.current, {
        center: defaultCenter,
        zoom: 13,
        maxZoom: 18,
        minZoom: 10,
        scrollWheelZoom: true,
        zoomControl: false,
        attributionControl: false,
      });

      L.tileLayer(
        `https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png?key=${CARTO_API_KEY}`,
        {
          maxZoom: 18,
          minZoom: 10,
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
          maxZoom: 18,
          minZoom: 10,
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

  // Click handler untuk mode pilih titik target lokasi
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (isPickingLocation && onPickLocation) {
        onPickLocation(e.latlng.lat, e.latlng.lng);
      }
    };

    map.on("click", handleClick);
    if (isPickingLocation) {
      map.getContainer().style.cursor = "crosshair";
    } else {
      map.getContainer().style.cursor = "";
    }

    return () => {
      map.off("click", handleClick);
    };
  }, [isPickingLocation, onPickLocation]);

  // Update Visualisasi Target & Buffer Circle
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

    const targetCoords: [number, number] | undefined =
      pickedPoint ??
      (scanResult ? [scanResult.center.lat, scanResult.center.lng] : selectedItem?.coordinates);
    const targetRadius: number | undefined =
      pickedPoint ? pickedRadius : (scanResult ? scanResult.radius_meters : selectedItem?.radius_meters);

    if (targetCoords && targetRadius) {
      const accentColor = getAccentColor();
      radiusCircleRef.current = L.circle(targetCoords, {
        radius: targetRadius,
        color: accentColor,
        weight: 1.5,
        dashArray: pickedPoint ? "4, 6" : undefined,
        fillColor: accentColor,
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(map);

      if (!pickedPoint) {
        const flyCoords = scanResult
          ? ([scanResult.center.lat, scanResult.center.lng] as [number, number])
          : selectedItem?.coordinates;
        const flyRadius = scanResult ? scanResult.radius_meters : selectedItem?.radius_meters;

        if (flyCoords && flyRadius) {
          const mapHeight = map.getSize().y || window.innerHeight || 800;
          const targetZoom = calculateBufferZoom(flyCoords[0], flyRadius, mapHeight);

          map.flyTo(flyCoords, targetZoom, {
            duration: isReduced ? 0 : 0.7,
          });
        }
      }
    }
  }, [activeId, items, selectedItem, pickedPoint, pickedRadius, scanResult, isReduced]);

  // Render Marker Titik Yang Sedang Dipilih User
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (pickedMarkerRef.current) {
      pickedMarkerRef.current.remove();
      pickedMarkerRef.current = null;
    }

    if (pickedPoint) {
      const pinHtml = `
        <div class="relative flex flex-col items-center">
          <div class="flex items-center gap-1.5 px-3 py-1 bg-slate-900 text-white text-[12px] font-semibold rounded-full shadow-xl border border-white/20 whitespace-nowrap animate-bounce">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            Target Lokasi
          </div>
          <div class="w-4 h-4 bg-slate-900 rotate-45 -mt-2 border-r border-b border-white/20"></div>
        </div>
      `;

      const targetIcon = L.divIcon({
        className: "!bg-transparent !border-0",
        iconSize: [120, 48],
        iconAnchor: [60, 48],
        html: pinHtml,
      });

      pickedMarkerRef.current = L.marker(pickedPoint, {
        icon: targetIcon,
        zIndexOffset: 2000,
      }).addTo(map);

      map.flyTo(pickedPoint, 14, { duration: isReduced ? 0 : 0.6 });
    }
  }, [pickedPoint, isReduced]);

  // Render Visualisasi 4 Kuadran & 240 Titik Bisnis Scan POI
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    quadrantLayersRef.current.forEach((l) => l.remove());
    quadrantLayersRef.current = [];
    poiMarkersRef.current.forEach((m) => m.remove());
    poiMarkersRef.current = [];
    anchorMarkersRef.current.forEach((m) => m.remove());
    anchorMarkersRef.current = [];

    if (!scanResult) return;

    const { quadrants, pois } = scanResult;

    // Gambar Bounding Box 4 Kuadran
    Object.entries(quadrants).forEach(([code, q]) => {
      const color = QUADRANT_COLORS[code as keyof typeof QUADRANT_COLORS] || "#3b82f6";
      const bounds: L.LatLngBoundsExpression = [
        [q.bounds.low.latitude, q.bounds.low.longitude],
        [q.bounds.high.latitude, q.bounds.high.longitude],
      ];

      const rect = L.rectangle(bounds, {
        color,
        weight: 1.5,
        dashArray: "3, 5",
        fillColor: color,
        fillOpacity: 0.05,
      }).addTo(map);

      const label = L.tooltip({
        permanent: true,
        direction: "center",
        className: "bg-white/90 text-slate-800 text-[11px] font-bold px-2 py-0.5 rounded shadow border border-slate-200",
      })
        .setContent(`${q.name} (${q.raw_count} titik)`)
        .setLatLng([q.center.latitude, q.center.longitude]);

      rect.bindTooltip(label);
      quadrantLayersRef.current.push(rect);
    });

    // Gambar Semua Titik Bisnis POI
    pois.forEach((poi) => {
      if (!poi.latitude || !poi.longitude) return;

      const marker = L.marker([poi.latitude, poi.longitude], {
        icon: createPoiIcon(poi),
        zIndexOffset: 500,
      }).addTo(map);

      const popupHtml = `
        <div class="p-2 min-w-[200px] text-left">
          <div class="text-[10px] font-bold uppercase tracking-wider text-blue-600 mb-0.5">
            ${poi.quadrant} • ${poi.primary_type}
          </div>
          <h4 class="text-[13px] font-bold text-slate-900 leading-snug">${poi.name}</h4>
          <p class="text-[11px] text-slate-500 mt-1">${poi.formatted_address || "Kota Bogor"}</p>
          <div class="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
            <span class="font-semibold text-slate-700">⭐ ${poi.rating ?? "-"} (${poi.user_rating_count} ulasan)</span>
            ${poi.distance_meters ? `<span class="text-slate-400">${Math.round(poi.distance_meters)}m</span>` : ""}
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      poiMarkersRef.current.push(marker);
    });

    // Gambar Titik Fasilitas Penunjang (Pendidikan, Mall, Transportasi)
    if (scanResult.anchors?.all) {
      scanResult.anchors.all.forEach((anchor) => {
        if (!anchor.latitude || !anchor.longitude) return;

        const cfg = ANCHOR_CONFIG[anchor.category] || {
          bg: "#475569",
          icon: "📍",
          label: "Fasilitas",
          ring: "ring-slate-300",
        };

        const marker = L.marker([anchor.latitude, anchor.longitude], {
          icon: createAnchorIcon(anchor),
          zIndexOffset: 800,
        }).addTo(map);

        const popupHtml = `
          <div class="p-2.5 min-w-[220px] text-left">
            <div class="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              <span>${cfg.icon}</span>
              <span>${cfg.label}</span>
              <span class="text-slate-300">•</span>
              <span class="text-indigo-600">${anchor.sub_type}</span>
            </div>
            <h4 class="text-[13px] font-bold text-slate-900 leading-snug">${anchor.name}</h4>
            <div class="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span class="font-semibold text-emerald-600">Jarak: ${Math.round(anchor.distance_meters)}m</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded ${
                anchor.within_radius
                  ? "bg-emerald-50 text-emerald-700 font-medium border border-emerald-200"
                  : "bg-slate-100 text-slate-500"
              }">
                ${anchor.within_radius ? "Dalam Buffer" : "Luar Buffer"}
              </span>
            </div>
          </div>
        `;

        marker.bindPopup(popupHtml);
        anchorMarkersRef.current.push(marker);
      });
    }

    // Otomatis pusatkan peta ke pusat area scan jika hasil scan baru muncul
    const mapHeight = map.getSize().y || window.innerHeight || 800;
    const targetZoom = calculateBufferZoom(
      scanResult.center.lat,
      scanResult.radius_meters,
      mapHeight
    );
    map.flyTo([scanResult.center.lat, scanResult.center.lng], targetZoom, {
      duration: isReduced ? 0 : 0.7,
    });
  }, [scanResult, isReduced]);

  // Render Marker Lokasi GPS Pengguna
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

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

  return (
    <div
      ref={mapContainerRef}
      className="fixed inset-0 h-[100dvh] w-[100vw] z-0 focus-visible:outline-none"
      tabIndex={-1}
      aria-label="Peta Spasial SPASI"
    />
  );
}
