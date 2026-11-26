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
import {
  DEFAULT_LAYER_VISIBILITY,
  type BasemapId,
  type MapLayerVisibility,
} from "./FullMapWrapper";

export const CARTO_API_KEY = process.env.NEXT_PUBLIC_CARTO_API_KEY ?? "";
const CARTO_KEY_QUERY = CARTO_API_KEY ? `?key=${encodeURIComponent(CARTO_API_KEY)}` : "";

export interface FullMapCanvasProps {
  items: RecentAnalysis[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onEmptyMapClick?: () => void;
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

const QUADRANT_SATELLITE_COLORS: Record<"NE" | "NW" | "SW" | "SE", string> = {
  NE: "#60A5FA",
  NW: "#34D399",
  SW: "#FBBF24",
  SE: "#C084FC",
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
    const width = 304;
    const height = 138;
    return L.divIcon({
      className: "custom-map-pin-active !bg-transparent !border-0",
      iconSize: [width, height],
      iconAnchor: [width / 2, height - 10],
      html,
    });
  }

  return L.divIcon({
    className: "custom-map-pin !bg-transparent !border-0",
    iconSize: [106, 42],
    iconAnchor: [53, 21],
    html,
  });
}

function createPoiIcon(poi: ScannedPoi) {
  const color = QUADRANT_COLORS[poi.quadrant] || "#1A49C6";
  const ratingText = poi.rating ? poi.rating.toFixed(1) : "";

  return L.divIcon({
    className: "!bg-transparent !border-0",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `
      <div style="background-color: ${color};" class="relative flex items-center justify-center w-[34px] h-[34px] rounded-full text-white border-2 border-white shadow-[0_0_0_2px_rgba(2,6,23,0.85),0_4px_12px_rgba(2,6,23,0.45)] text-type-label font-bold tabular-nums cursor-pointer map-marker-hover transition-transform duration-150">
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

const ANCHOR_WHITE_SVGS: Record<string, string> = {
  education: renderToStaticMarkup(<GraduationCap className="h-4 w-4 text-white" strokeWidth={1.75} aria-hidden="true" />),
  mall: renderToStaticMarkup(<ShoppingBag className="h-4 w-4 text-white" strokeWidth={1.75} aria-hidden="true" />),
  transit: renderToStaticMarkup(<TrainFront className="h-4 w-4 text-white" strokeWidth={1.75} aria-hidden="true" />),
  default: renderToStaticMarkup(<MapPin className="h-4 w-4 text-white" strokeWidth={1.75} aria-hidden="true" />),
};

const ANCHOR_SLATE_SVGS: Record<string, string> = {
  education: renderToStaticMarkup(<GraduationCap className="h-4 w-4 text-slate-700" strokeWidth={1.75} aria-hidden="true" />),
  mall: renderToStaticMarkup(<ShoppingBag className="h-4 w-4 text-slate-700" strokeWidth={1.75} aria-hidden="true" />),
  transit: renderToStaticMarkup(<TrainFront className="h-4 w-4 text-slate-700" strokeWidth={1.75} aria-hidden="true" />),
  default: renderToStaticMarkup(<MapPin className="h-4 w-4 text-slate-700" strokeWidth={1.75} aria-hidden="true" />),
};

const STAR_SVG = renderToStaticMarkup(
  <Star className="inline-block h-4 w-4 fill-amber-500 text-amber-500 -mt-0.5 mr-1" strokeWidth={1.75} aria-hidden="true" />
);

function createAnchorIcon(anchor: AnchorItem) {
  const cfg = ANCHOR_CONFIG[anchor.category] || {
    bg: "#334155",
    label: "Fasilitas",
    ring: "ring-slate-300",
  };
  const iconMarkup = ANCHOR_WHITE_SVGS[anchor.category] ?? ANCHOR_WHITE_SVGS.default;

  return L.divIcon({
    className: "!bg-transparent !border-0",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `
      <div style="background-color: ${cfg.bg};" class="relative flex items-center justify-center w-[34px] h-[34px] rounded-lg text-white border-2 border-white shadow-[0_0_0_2px_rgba(2,6,23,0.85),0_4px_12px_rgba(2,6,23,0.45)] cursor-pointer map-marker-hover transition-transform duration-150">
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
      `https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png${CARTO_KEY_QUERY}`,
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
    `https://{s}.basemaps.cartocdn.com/rastertiles/voyager_nolabels/{z}/{x}/{y}{r}.png${CARTO_KEY_QUERY}`,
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
    `https://{s}.basemaps.cartocdn.com/rastertiles/voyager_only_labels/{z}/{x}/{y}{r}.png${CARTO_KEY_QUERY}`,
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
  onEmptyMapClick,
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
  const radiusGroupRef = useRef<L.LayerGroup | null>(null);
  const pickedMarkerRef = useRef<L.Marker | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const prevActiveIdRef = useRef<string | null>(null);
  const isPickingLocationRef = useRef(isPickingLocation);
  const onPickLocationRef = useRef(onPickLocation);
  isPickingLocationRef.current = isPickingLocation;
  onPickLocationRef.current = onPickLocation;

  const activeId = selectedId ?? null;
  const selectedItem = activeId ? items.find((i) => i.analysis_id === activeId) ?? null : null;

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
        preferCanvas: true,
      });

      basemapLayersRef.current = attachBasemapLayers(map, basemap);
      radiusGroupRef.current = L.layerGroup().addTo(map);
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
      if (!pickedPoint && !scanResult) {
        radiusGroupRef.current?.clearLayers();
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
      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        if (isPickingLocationRef.current) {
          onPickLocationRef.current?.(e.latlng.lat, e.latlng.lng);
          return;
        }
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
      if (isPickingLocation) {
        onPickLocation?.(e.latlng.lat, e.latlng.lng);
        return;
      }

      const target = e.originalEvent.target as HTMLElement | null;
      if (target?.closest(".leaflet-marker-icon, .leaflet-popup")) {
        return;
      }

      onEmptyMapClick?.();
    };

    map.on("click", handleClick);
    map.getContainer().style.cursor = isPickingLocation ? "crosshair" : "";
    const markerPane = map.getPane("markerPane");
    if (markerPane) {
      markerPane.style.pointerEvents = isPickingLocation ? "none" : "";
    }

    return () => {
      map.off("click", handleClick);
      if (markerPane) {
        markerPane.style.pointerEvents = "";
      }
    };
  }, [isPickingLocation, onPickLocation, onEmptyMapClick]);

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
  }, [activeId, items, selectedItem, pickedPoint, scanResult, isReduced]);

  useEffect(() => {
    const radiusGroup = radiusGroupRef.current;
    if (!radiusGroup) return;

    radiusGroup.clearLayers();

    const targetCoords: [number, number] | undefined =
      pickedPoint ??
      (scanResult ? [scanResult.center.lat, scanResult.center.lng] : selectedItem?.coordinates);
    const targetRadius: number | undefined = pickedPoint
      ? pickedRadius
      : scanResult
        ? scanResult.radius_meters
        : selectedItem?.radius_meters;

    if (!targetCoords || !targetRadius) return;

    const isSatellite = basemap === "esri-satellite";
    const accentColor = getAccentColor();

    L.circle(targetCoords, {
      radius: targetRadius,
      color: isSatellite ? "#020617" : "#FFFFFF",
      weight: isSatellite ? 7 : 6,
      opacity: isSatellite ? 0.78 : 0.92,
      fill: false,
      interactive: false,
    }).addTo(radiusGroup);

    L.circle(targetCoords, {
      radius: targetRadius,
      color: isSatellite ? "#38BDF8" : accentColor,
      weight: 3,
      opacity: 1,
      dashArray: pickedPoint ? "6, 6" : undefined,
      fillColor: isSatellite ? "#38BDF8" : accentColor,
      fillOpacity: isSatellite ? 0.18 : 0.13,
      interactive: false,
    }).addTo(radiusGroup);
  }, [selectedItem, pickedPoint, pickedRadius, scanResult, basemap]);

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
          <div class="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-950 text-white text-type-label font-semibold rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(2,6,23,0.85),0_8px_20px_rgba(2,6,23,0.48)] whitespace-nowrap">
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 ring-1 ring-white/80"></span>
            Target Lokasi
          </div>
          <div class="w-3.5 h-3.5 bg-slate-950 rotate-45 -mt-2 border-r-2 border-b-2 border-white"></div>
        </div>
      `;

      const targetIcon = L.divIcon({
        className: "!bg-transparent !border-0",
        iconSize: [148, 54],
        iconAnchor: [74, 54],
        html: pinHtml,
      });

      pickedMarkerRef.current = L.marker(pickedPoint, {
        icon: targetIcon,
        zIndexOffset: 2000,
        interactive: false,
      }).addTo(map);

      map.flyTo(pickedPoint, 14, { duration: isReduced ? 0 : 0.6 });
    }
  }, [pickedPoint, isReduced]);

  useEffect(() => {
    const quadrantGroup = quadrantGroupRef.current;
    if (!quadrantGroup) return;

    quadrantGroup.clearLayers();

    if (!scanResult) return;

    const isSatellite = basemap === "esri-satellite";
    const { quadrants } = scanResult;

    Object.entries(quadrants).forEach(([code, q]) => {
      const quadrantKey = code as keyof typeof QUADRANT_COLORS;
      const color = isSatellite
        ? QUADRANT_SATELLITE_COLORS[quadrantKey] || "#60A5FA"
        : QUADRANT_COLORS[quadrantKey] || "#1A49C6";
      const bounds: L.LatLngBoundsExpression = [
        [q.bounds.low.latitude, q.bounds.low.longitude],
        [q.bounds.high.latitude, q.bounds.high.longitude],
      ];

      const casingRect = L.rectangle(bounds, {
        color: isSatellite ? "#020617" : "#FFFFFF",
        weight: 5,
        opacity: isSatellite ? 0.78 : 0.92,
        fill: false,
        interactive: false,
      });

      const rect = L.rectangle(bounds, {
        color,
        weight: 2.5,
        dashArray: "6, 6",
        fillColor: color,
        fillOpacity: isSatellite ? 0.14 : 0.08,
        interactive: false,
      });

      const label = L.tooltip({
        permanent: true,
        direction: "center",
        className:
          "!bg-slate-950/95 !text-white !border-2 !border-white !text-type-label !font-bold !px-2.5 !py-1 !rounded-lg !shadow-[0_4px_14px_rgba(2,6,23,0.45)]",
      })
        .setContent(`${escapeHtml(q.name)} (${Number(q.raw_count) || 0} titik)`)
        .setLatLng([q.center.latitude, q.center.longitude]);

      rect.bindTooltip(label);
      quadrantGroup.addLayer(casingRect);
      quadrantGroup.addLayer(rect);
    });
  }, [scanResult, basemap]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const competitorGroup = competitorGroupRef.current;
    const anchorGroup = anchorGroupRef.current;
    if (!map || !competitorGroup || !anchorGroup) return;

    competitorGroup.clearLayers();
    anchorGroup.clearLayers();

    if (!scanResult) return;

    const { pois } = scanResult;

    pois.forEach((poi) => {
      if (!poi.latitude || !poi.longitude) return;

      const marker = L.marker([poi.latitude, poi.longitude], {
        icon: createPoiIcon(poi),
        zIndexOffset: 500,
      });

      const popupHtml = `
        <div class="p-2 min-w-[220px] text-left">
          <div class="text-type-label font-semibold text-accent mb-0.5">
            ${escapeHtml(poi.quadrant)} · ${escapeHtml(poi.primary_type)}
          </div>
          <h4 class="text-type-body font-bold text-slate-900">${escapeHtml(poi.name)}</h4>
          <p class="text-type-secondary text-slate-600 mt-1">${escapeHtml(poi.formatted_address || "Kota Bogor")}</p>
          <div class="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-type-label">
            <span class="font-semibold text-slate-800">${STAR_SVG}${Number.isFinite(Number(poi.rating)) ? Number(poi.rating).toFixed(1) : "-"} (${Number(poi.user_rating_count) || 0} ulasan)</span>
            ${poi.distance_meters ? `<span class="text-slate-600 tabular-nums">${Math.round(Number(poi.distance_meters) || 0)}m</span>` : ""}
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
        const badgeIcon = ANCHOR_SLATE_SVGS[anchor.category] ?? ANCHOR_SLATE_SVGS.default;

        const marker = L.marker([anchor.latitude, anchor.longitude], {
          icon: createAnchorIcon(anchor),
          zIndexOffset: 800,
        });

        const popupHtml = `
          <div class="p-2.5 min-w-[230px] text-left">
            <div class="flex items-center gap-1.5 text-type-label font-semibold text-slate-600 mb-1">
              ${badgeIcon}
              <span>${cfg.label}</span>
              <span class="text-slate-400">·</span>
              <span class="text-indigo-700">${escapeHtml(anchor.sub_type)}</span>
            </div>
            <h4 class="text-type-body font-bold text-slate-900">${escapeHtml(anchor.name)}</h4>
            <div class="mt-2 pt-2 border-t border-slate-200 flex items-center justify-between text-type-label">
              <span class="font-semibold text-emerald-700 tabular-nums">Jarak: ${Math.round(Number(anchor.distance_meters) || 0)}m</span>
              <span class="text-type-label px-2 py-0.5 rounded ${
                anchor.within_radius
                  ? "bg-emerald-50 text-emerald-800 font-semibold"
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
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        html: `
          <div class="relative flex h-7 w-7 items-center justify-center pointer-events-none select-none">
            <span class="user-location-pulse-dot absolute h-6 w-6 rounded-full bg-sky-400/50"></span>
            <span class="relative h-4 w-4 rounded-full bg-accent border-2 border-white shadow-[0_0_0_2px_rgba(2,6,23,0.85),0_4px_10px_rgba(2,6,23,0.45)]"></span>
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
    const markers = markersRef.current;
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
      markers.clear();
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
