"use client";

import { useEffect, useRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import L from "leaflet";
import { useReducedMotion } from "framer-motion";
import { GraduationCap, MapPin, ShoppingBag, Star, TrainFront } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import type { AnchorItem, ScannedPoi, SpatialScanResult } from "@/types/scan";
import { ScoreMarker } from "@/components/ui/score-marker";
import { BOGOR_CENTER, calculateBufferZoom, isNearBogor } from "@/lib/geo";

export const CARTO_API_KEY =
  process.env.NEXT_PUBLIC_CARTO_API_KEY ?? "cb1_4n9g_1_45fdd3ddc004a3d8acdd2000";

export type BasemapId = "carto-voyager" | "osm-standard" | "carto-positron" | "esri-satellite";

export interface MapLayerVisibility {
  competitors: boolean;
  anchors: boolean;
  quadrants: boolean;
}

export const DEFAULT_LAYER_VISIBILITY: MapLayerVisibility = {
  competitors: true,
  anchors: true,
  quadrants: true,
};

export interface FullMapCanvasProps {
  items: RecentAnalysis[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onMapReady?: (map: L.Map) => void;
  userLocation?: [number, number] | null;
  isPickingLocation?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
  pickedPoint?: [number, number] | null;
  pickedRadius?: number;
  scanResult?: SpatialScanResult | null;
  basemap?: BasemapId;
  layerVisibility?: MapLayerVisibility;
}

const QUADRANT_COLORS = {
  NE: "#1A49C6",
  NW: "#059669",
  SW: "#D97706",
  SE: "#7C3AED",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getAccentColor(): string {
  if (typeof window === "undefined") return "rgb(26, 73, 198)";
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  if (!raw) return "rgb(26, 73, 198)";
  return raw.includes(" ") ? `rgb(${raw.split(/\s+/).join(", ")})` : raw;
}

function createPinIcon(item: RecentAnalysis, isSelected: boolean) {
  const html = renderToStaticMarkup(
    <ScoreMarker
      score={item.score}
      classification={item.classification}
      title={item.title}
      businessType={item.business_type}
      variant={isSelected ? "callout" : "compact"}
    />
  );

  if (isSelected) {
    const width = 280;
    const height = 112;
    return L.divIcon({
      className: "custom-map-pin-active !bg-transparent !border-0",
      iconSize: [width, height],
      iconAnchor: [width / 2, height - 8],
      html,
    });
  }

  return L.divIcon({
    className: "custom-map-pin !bg-transparent !border-0",
    iconSize: [82, 40],
    iconAnchor: [41, 20],
    html,
  });
}

function createPoiIcon(poi: ScannedPoi) {
  const color = QUADRANT_COLORS[poi.quadrant] || "#1A49C6";
  const ratingText = poi.rating ? poi.rating.toFixed(1) : "";

  return L.divIcon({
    className: "!bg-transparent !border-0",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    html: `
      <div style="background-color: ${color};" class="relative flex items-center justify-center w-7 h-7 rounded-full text-white shadow-[0_3px_10px_rgba(15,23,42,0.3)] border-2 border-white text-[10px] font-bold tabular-nums cursor-pointer hover:scale-125 transition-transform duration-150">
        ${ratingText ? `<span>${ratingText}</span>` : `<span class="w-2 h-2 rounded-full bg-white"></span>`}
      </div>
    `,
  });
}

const ANCHOR_CONFIG: Record<
  string,
  { bg: string; label: string; ring: string }
> = {
  education: {
    bg: "#4338CA",
    label: "Pendidikan",
    ring: "ring-indigo-300",
  },
  mall: {
    bg: "#B45309",
    label: "Pusat Belanja",
    ring: "ring-amber-300",
  },
  transit: {
    bg: "#047857",
    label: "Transportasi",
    ring: "ring-emerald-300",
  },
};

function renderAnchorSvg(category: string, sizeClass = "w-4 h-4"): string {
  if (category === "education") {
    return renderToStaticMarkup(<GraduationCap className={sizeClass} strokeWidth={2} aria-hidden="true" />);
  }
  if (category === "mall") {
    return renderToStaticMarkup(<ShoppingBag className={sizeClass} strokeWidth={2} aria-hidden="true" />);
  }
  if (category === "transit") {
    return renderToStaticMarkup(<TrainFront className={sizeClass} strokeWidth={2} aria-hidden="true" />);
  }
  return renderToStaticMarkup(<MapPin className={sizeClass} strokeWidth={2} aria-hidden="true" />);
}

const STAR_SVG = renderToStaticMarkup(
  <Star className="inline-block w-3 h-3 fill-amber-500 text-amber-500 -mt-0.5 mr-0.5" strokeWidth={2} aria-hidden="true" />
);

function createAnchorIcon(anchor: AnchorItem) {
  const cfg = ANCHOR_CONFIG[anchor.category] || {
    bg: "#334155",
    label: "Fasilitas",
    ring: "ring-slate-300",
  };
  const iconMarkup = renderAnchorSvg(anchor.category, "w-4 h-4 text-white");

  return L.divIcon({
    className: "!bg-transparent !border-0",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `
      <div style="background-color: ${cfg.bg};" class="relative flex items-center justify-center w-8 h-8 rounded-lg text-white shadow-[0_4px_12px_rgba(15,23,42,0.32)] border-2 border-white cursor-pointer hover:scale-125 transition-transform duration-150 ring-2 ${cfg.ring}">
        ${iconMarkup}
      </div>
    `,
  });
}

function attachBasemapLayers(map: L.Map, basemap: BasemapId): L.TileLayer[] {
  if (basemap === "osm-standard") {
    const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      minZoom: 10,
    }).addTo(map);
    return [osm];
  }

  if (basemap === "carto-positron") {
    const positron = L.tileLayer(
      `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png?key=${CARTO_API_KEY}`,
      {
        maxZoom: 18,
        minZoom: 10,
      }
    ).addTo(map);
    return [positron];
  }

  if (basemap === "esri-satellite") {
    const satellite = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        maxZoom: 18,
        minZoom: 10,
      }
    ).addTo(map);
    return [satellite];
  }

  const base = L.tileLayer(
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

  const labels = L.tileLayer(
    `https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png?key=${CARTO_API_KEY}`,
    {
      pane: "labelsPane",
      maxZoom: 18,
      minZoom: 10,
    }
  ).addTo(map);

  return [base, labels];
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
  basemap = "carto-voyager",
  layerVisibility = DEFAULT_LAYER_VISIBILITY,
}: FullMapCanvasProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const basemapLayersRef = useRef<L.TileLayer[]>([]);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const competitorGroupRef = useRef<L.LayerGroup | null>(null);
  const anchorGroupRef = useRef<L.LayerGroup | null>(null);
  const quadrantGroupRef = useRef<L.LayerGroup | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const pickedMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const prevActiveIdRef = useRef<string | null>(null);

  const activeId = selectedId ?? items[0]?.analysis_id ?? null;
  const selectedItem = items.find((i) => i.analysis_id === activeId) ?? items[0] ?? null;

  const shouldReduceMotion = useReducedMotion();
  const isReduced = Boolean(shouldReduceMotion);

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

      basemapLayersRef.current = attachBasemapLayers(map, basemap);
      competitorGroupRef.current = L.layerGroup().addTo(map);
      anchorGroupRef.current = L.layerGroup().addTo(map);
      quadrantGroupRef.current = L.layerGroup().addTo(map);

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
    const map = mapInstanceRef.current;
    if (!map) return;

    basemapLayersRef.current.forEach((layer) => layer.remove());
    basemapLayersRef.current = attachBasemapLayers(map, basemap);
  }, [basemap]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const toggleGroup = (group: L.LayerGroup | null, visible: boolean) => {
      if (!group) return;
      const hasLayer = map.hasLayer(group);
      if (visible && !hasLayer) {
        group.addTo(map);
      } else if (!visible && hasLayer) {
        map.removeLayer(group);
      }
    };

    toggleGroup(competitorGroupRef.current, layerVisibility.competitors);
    toggleGroup(anchorGroupRef.current, layerVisibility.anchors);
    toggleGroup(quadrantGroupRef.current, layerVisibility.quadrants);
  }, [layerVisibility.competitors, layerVisibility.anchors, layerVisibility.quadrants]);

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
        weight: 2,
        dashArray: pickedPoint ? "5, 6" : undefined,
        fillColor: accentColor,
        fillOpacity: 0.1,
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
          <div class="flex items-center gap-1.5 px-3 py-1 bg-slate-900 text-white text-[12px] font-semibold rounded-full shadow-hud border border-white/25 whitespace-nowrap">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            Target Lokasi
          </div>
          <div class="w-3.5 h-3.5 bg-slate-900 rotate-45 -mt-2 border-r border-b border-white/25"></div>
        </div>
      `;

      const targetIcon = L.divIcon({
        className: "!bg-transparent !border-0",
        iconSize: [124, 48],
        iconAnchor: [62, 48],
        html: pinHtml,
      });

      pickedMarkerRef.current = L.marker(pickedPoint, {
        icon: targetIcon,
        zIndexOffset: 2000,
      }).addTo(map);

      map.flyTo(pickedPoint, 14, { duration: isReduced ? 0 : 0.6 });
    }
  }, [pickedPoint, isReduced]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const competitorGroup = competitorGroupRef.current;
    const anchorGroup = anchorGroupRef.current;
    const quadrantGroup = quadrantGroupRef.current;
    if (!map || !competitorGroup || !anchorGroup || !quadrantGroup) return;

    quadrantGroup.clearLayers();
    competitorGroup.clearLayers();
    anchorGroup.clearLayers();

    if (!scanResult) return;

    const { quadrants, pois } = scanResult;

    Object.entries(quadrants).forEach(([code, q]) => {
      const color = QUADRANT_COLORS[code as keyof typeof QUADRANT_COLORS] || "#1A49C6";
      const bounds: L.LatLngBoundsExpression = [
        [q.bounds.low.latitude, q.bounds.low.longitude],
        [q.bounds.high.latitude, q.bounds.high.longitude],
      ];

      const rect = L.rectangle(bounds, {
        color,
        weight: 1.5,
        dashArray: "4, 5",
        fillColor: color,
        fillOpacity: 0.06,
      });

      const label = L.tooltip({
        permanent: true,
        direction: "center",
        className:
          "bg-white/95 text-slate-900 text-[11px] font-bold px-2 py-0.5 rounded-md shadow-sm border border-slate-300",
      })
        .setContent(`${q.name} (${q.raw_count} titik)`)
        .setLatLng([q.center.latitude, q.center.longitude]);

      rect.bindTooltip(label);
      quadrantGroup.addLayer(rect);
    });

    pois.forEach((poi) => {
      if (!poi.latitude || !poi.longitude) return;

      const marker = L.marker([poi.latitude, poi.longitude], {
        icon: createPoiIcon(poi),
        zIndexOffset: 500,
      });

      const popupHtml = `
        <div class="p-2 min-w-[200px] text-left">
          <div class="text-[10px] font-bold uppercase tracking-wider text-accent mb-0.5">
            ${escapeHtml(poi.quadrant)} • ${escapeHtml(poi.primary_type)}
          </div>
          <h4 class="text-[13px] font-bold text-slate-900 leading-snug">${escapeHtml(poi.name)}</h4>
          <p class="text-[11px] text-slate-600 mt-1">${escapeHtml(poi.formatted_address || "Kota Bogor")}</p>
          <div class="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
            <span class="font-semibold text-slate-800">${STAR_SVG}${poi.rating ?? "-"} (${poi.user_rating_count} ulasan)</span>
            ${poi.distance_meters ? `<span class="text-slate-600 font-mono tabular-nums">${Math.round(poi.distance_meters)}m</span>` : ""}
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      competitorGroup.addLayer(marker);
    });

    if (scanResult.anchors?.all) {
      scanResult.anchors.all.forEach((anchor) => {
        if (!anchor.latitude || !anchor.longitude) return;

        const cfg = ANCHOR_CONFIG[anchor.category] || {
          bg: "#334155",
          label: "Fasilitas",
          ring: "ring-slate-300",
        };
        const badgeIcon = renderAnchorSvg(anchor.category, "w-3 h-3 text-slate-700");

        const marker = L.marker([anchor.latitude, anchor.longitude], {
          icon: createAnchorIcon(anchor),
          zIndexOffset: 800,
        });

        const popupHtml = `
          <div class="p-2.5 min-w-[220px] text-left">
            <div class="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-600 mb-1">
              ${badgeIcon}
              <span>${cfg.label}</span>
              <span class="text-slate-400">•</span>
              <span class="text-indigo-700">${escapeHtml(anchor.sub_type)}</span>
            </div>
            <h4 class="text-[13px] font-bold text-slate-900 leading-snug">${escapeHtml(anchor.name)}</h4>
            <div class="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
              <span class="font-semibold text-emerald-700 font-mono tabular-nums">Jarak: ${Math.round(anchor.distance_meters)}m</span>
              <span class="text-[10px] px-1.5 py-0.5 rounded ${
                anchor.within_radius
                  ? "bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200"
                  : "bg-slate-100 text-slate-600"
              }">
                ${anchor.within_radius ? "Dalam Buffer" : "Luar Buffer"}
              </span>
            </div>
          </div>
        `;

        marker.bindPopup(popupHtml);
        anchorGroup.addLayer(marker);
      });
    }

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
            <span class="user-location-pulse-dot absolute h-5 w-5 rounded-full bg-accent-light"></span>
            <span class="relative h-3.5 w-3.5 rounded-full bg-accent ring-2 ring-white shadow-md"></span>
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
