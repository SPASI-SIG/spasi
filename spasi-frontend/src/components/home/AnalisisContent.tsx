"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Check,
  Crosshair,
  GraduationCap,
  MapPin,
  Plus,
  Scissors,
  Search,
  ShoppingBag,
  Star,
  TrainFront,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import { PanelHero } from "./PanelHero";
import type { BusinessType } from "@/types/spatial";
import type { ScannedPoi, SpatialScanResult } from "@/types/scan";
import { scanService } from "@/services/scan.service";
import { cn } from "@/lib/utils";

export interface AnalisisContentProps {
  onClose?: () => void;
  isPickingLocation: boolean;
  onTogglePickLocation: () => void;
  pickedPoint: [number, number] | null;
  radius: number;
  onRadiusChange: (radius: number) => void;
  onScanSuccess: (result: SpatialScanResult) => void;
  viewingResult: SpatialScanResult | null;
  onBackToSearch?: () => void;
  defaultSector?: BusinessType;
}

const SECTOR_OPTIONS: {
  id: BusinessType;
  title: string;
  desc: string;
  icon: typeof Utensils;
}[] = [
  {
    id: "fnb",
    title: "Kuliner (F&B)",
    desc: "Kafe, restoran, rumah makan, dan bakery.",
    icon: Utensils,
  },
  {
    id: "retail",
    title: "Ritel & Belanja",
    desc: "Minimarket, supermarket, dan toko kelontong.",
    icon: ShoppingBag,
  },
  {
    id: "services",
    title: "Jasa & Layanan",
    desc: "Laundry, barbershop, salon, dan bengkel.",
    icon: Scissors,
  },
];

const RADIUS_PRESETS = [
  { value: 500, label: "500 m" },
  { value: 1000, label: "1.0 km" },
  { value: 1500, label: "1.5 km" },
  { value: 3000, label: "3.0 km" },
];

const QUADRANT_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  NE: { label: "I (NE - Timur Laut)", bg: "bg-accent-soft", text: "text-accent" },
  NW: { label: "II (NW - Barat Laut)", bg: "bg-emerald-100", text: "text-emerald-900" },
  SW: { label: "III (SW - Barat Daya)", bg: "bg-amber-100", text: "text-amber-900" },
  SE: { label: "IV (SE - Tenggara)", bg: "bg-purple-100", text: "text-purple-900" },
};

export function AnalisisContent({
  onClose,
  isPickingLocation,
  onTogglePickLocation,
  pickedPoint,
  radius,
  onRadiusChange,
  onScanSuccess,
  viewingResult,
  onBackToSearch,
  defaultSector = "fnb",
}: AnalisisContentProps) {
  const [sector, setSector] = useState<BusinessType>(defaultSector);
  const [title, setTitle] = useState("Rencana Bisnis Baru");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedQuadrantFilter, setSelectedQuadrantFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setSector(defaultSector);
  }, [defaultSector]);

  const handleStartScan = async () => {
    if (!pickedPoint) {
      setErrorMsg("Silakan pilih titik lokasi di peta terlebih dahulu.");
      return;
    }

    try {
      setLoading(true);
      setErrorMsg(null);
      const result = await scanService.scanQuadrants({
        lat: pickedPoint[0],
        lng: pickedPoint[1],
        radius,
        sector,
        title,
        save: true,
      });

      onScanSuccess(result);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Gagal menjalankan scan 4 kuadran.");
    } finally {
      setLoading(false);
    }
  };

  const filteredPois: ScannedPoi[] = viewingResult
    ? viewingResult.pois.filter((p) => {
        const matchQuad = selectedQuadrantFilter === "ALL" || p.quadrant === selectedQuadrantFilter;
        const matchQuery =
          !searchQuery.trim() ||
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.formatted_address.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.primary_type.toLowerCase().includes(searchQuery.toLowerCase());
        return matchQuad && matchQuery;
      })
    : [];

  return (
    <div className="flex flex-col relative min-h-full">
      <PanelHero
        eyebrow="Ruang Kerja"
        title="Ruang Analisis Spasial"
        onClose={onClose ?? (() => {})}
      />

      <div className="relative -mt-6 z-10 w-full rounded-t-[28px] bg-white shadow-floating border-t border-slate-200/80 flex flex-col gap-5 px-6 pt-6 pb-10 panel-stagger">
        {viewingResult ? (
          <div className="flex flex-col gap-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-accent">
                  Hasil Evaluasi 4 Kuadran
                </span>
                <h3 className="font-display text-[19px] font-bold tracking-tight text-slate-900 leading-tight mt-0.5 tabular-nums">
                  {viewingResult.total_unique_points} Bisnis Terdeteksi
                </h3>
                <p className="text-[12px] text-slate-600 mt-1 tabular-nums">
                  Total {viewingResult.total_raw_points} data ditarik ({viewingResult.total_unique_points} unik).
                </p>
              </div>

              {onBackToSearch && (
                <button
                  type="button"
                  onClick={onBackToSearch}
                  className="inline-flex shrink-0 items-center gap-1 text-[12px] font-semibold text-accent hover:bg-accent hover:text-white bg-accent-soft px-3 py-1.5 rounded-xl border border-accent-border active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                  <span>Scan Baru</span>
                </button>
              )}
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between shadow-sm">
              <div>
                <span className="text-[11px] text-slate-300 font-medium">Skor Kelayakan Lokasi</span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl font-display font-bold tracking-tight text-white tabular-nums">
                    {viewingResult.score}%
                  </span>
                  <span className="text-xs font-semibold text-emerald-300">
                    {viewingResult.classification}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-300">Rating Rata-rata</span>
                <p className="inline-flex items-center gap-1 text-lg font-bold text-amber-300 mt-0.5 tabular-nums">
                  <Star className="h-4 w-4 fill-amber-300 text-amber-300" aria-hidden="true" />
                  <span>{viewingResult.average_competitor_rating}</span>
                </p>
              </div>
            </div>

            {viewingResult.anchors && (
              <div className="flex flex-col gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-left">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    Fasilitas Penunjang
                  </span>
                  <span className="text-[11px] font-semibold text-accent bg-accent-soft px-2 py-0.5 rounded-full border border-accent-border tabular-nums">
                    {viewingResult.anchors.summary.total_in_radius} Dalam Radius
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <GraduationCap className="h-3.5 w-3.5 text-indigo-700 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span className="font-bold text-slate-900">Edukasi</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                        {viewingResult.anchors.summary.education_in_radius} titik
                      </p>
                    </div>
                    {viewingResult.anchors.summary.nearest_education && (
                      <div className="mt-2 pt-1.5 border-t border-slate-100">
                        <p className="text-[10.5px] font-semibold text-indigo-800 truncate">
                          {viewingResult.anchors.summary.nearest_education.name}
                        </p>
                        <span className="text-[10px] text-slate-600 font-mono tabular-nums">
                          {Math.round(viewingResult.anchors.summary.nearest_education.distance_meters)}m
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <Building2 className="h-3.5 w-3.5 text-amber-700 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span className="font-bold text-slate-900">Belanja</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                        {viewingResult.anchors.summary.mall_in_radius} titik
                      </p>
                    </div>
                    {viewingResult.anchors.summary.nearest_mall && (
                      <div className="mt-2 pt-1.5 border-t border-slate-100">
                        <p className="text-[10.5px] font-semibold text-amber-800 truncate">
                          {viewingResult.anchors.summary.nearest_mall.name}
                        </p>
                        <span className="text-[10px] text-slate-600 font-mono tabular-nums">
                          {Math.round(viewingResult.anchors.summary.nearest_mall.distance_meters)}m
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1.5 text-[11px]">
                        <TrainFront className="h-3.5 w-3.5 text-emerald-700 shrink-0" strokeWidth={2} aria-hidden="true" />
                        <span className="font-bold text-slate-900">Transit</span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                        {viewingResult.anchors.summary.transit_in_radius} titik
                      </p>
                    </div>
                    {viewingResult.anchors.summary.nearest_transit && (
                      <div className="mt-2 pt-1.5 border-t border-slate-100">
                        <p className="text-[10.5px] font-semibold text-emerald-800 truncate">
                          {viewingResult.anchors.summary.nearest_transit.name}
                        </p>
                        <span className="text-[10px] text-slate-600 font-mono tabular-nums">
                          {Math.round(viewingResult.anchors.summary.nearest_transit.distance_meters)}m
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {viewingResult.score_breakdown && (
                  <div className="pt-2 border-t border-slate-200 flex flex-col gap-1.5 text-[11px]">
                    <span className="font-bold text-slate-800">Pembobotan Kriteria SPK</span>
                    <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
                      <div className="p-1.5 rounded-lg bg-accent-soft border border-accent-border">
                        <span className="block text-slate-700 font-medium text-[10.5px]">Pasar</span>
                        <span className="font-bold text-accent text-[12px]">
                          {viewingResult.score_breakdown.market_score}%
                        </span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-indigo-50 border border-indigo-200/80">
                        <span className="block text-slate-700 font-medium text-[10.5px]">Edukasi</span>
                        <span className="font-bold text-indigo-800 text-[12px]">
                          {viewingResult.score_breakdown.education_score}%
                        </span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-emerald-50 border border-emerald-200/80">
                        <span className="block text-slate-700 font-medium text-[10.5px]">Transit</span>
                        <span className="font-bold text-emerald-800 text-[12px]">
                          {viewingResult.score_breakdown.transit_score}%
                        </span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-amber-50 border border-amber-200/80">
                        <span className="block text-slate-700 font-medium text-[10.5px]">Mall</span>
                        <span className="font-bold text-amber-800 text-[12px]">
                          {viewingResult.score_breakdown.mall_score}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-col gap-2">
              <span className="text-[12px] font-bold text-slate-800">Filter Kuadran Geografis</span>
              <div className="grid grid-cols-5 gap-1.5 text-[11px] font-semibold">
                <button
                  type="button"
                  aria-pressed={selectedQuadrantFilter === "ALL"}
                  onClick={() => setSelectedQuadrantFilter("ALL")}
                  className={cn(
                    "py-1.5 rounded-lg border tabular-nums transition-[color,background-color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    selectedQuadrantFilter === "ALL"
                      ? "bg-slate-900 text-white border-slate-900"
                      : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                  )}
                >
                  Semua ({viewingResult.total_unique_points})
                </button>
                {(["NE", "NW", "SW", "SE"] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={selectedQuadrantFilter === q}
                    onClick={() => setSelectedQuadrantFilter(q)}
                    className={cn(
                      "py-1.5 rounded-lg border tabular-nums transition-[color,background-color,border-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      selectedQuadrantFilter === q
                        ? "bg-accent text-white border-accent"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                    )}
                  >
                    {q} ({viewingResult.quadrants[q]?.raw_count ?? 0})
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <label htmlFor="poi-search-input" className="sr-only">
                Cari nama bisnis, jalan, atau tipe kompetitor
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500"
                strokeWidth={2}
                aria-hidden="true"
              />
              <input
                id="poi-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama bisnis, jalan, atau tipe..."
                className="w-full pl-9 pr-9 py-2 rounded-xl border border-slate-300 bg-white text-[12.5px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Hapus pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-6 w-6 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-col gap-2.5 max-h-[380px] overflow-y-auto pr-1 scroll-thin">
              {filteredPois.length === 0 ? (
                <div className="p-6 text-center text-slate-600 text-xs bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                  Tidak ada bisnis yang cocok dengan filter.
                </div>
              ) : (
                filteredPois.map((poi, idx) => {
                  const badge = QUADRANT_BADGES[poi.quadrant] || QUADRANT_BADGES.NE;
                  return (
                    <div
                      key={poi.place_id || idx}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-accent-border hover:shadow-sm transition-[border-color,box-shadow] duration-150 text-left flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={cn("text-[10.5px] font-bold px-2 py-0.5 rounded-full", badge.bg, badge.text)}>
                          Kuadran {poi.quadrant}
                        </span>
                        <div className="flex items-center gap-1 text-[11.5px] font-semibold text-slate-800 tabular-nums">
                          <Star className="h-3 w-3 fill-amber-500 text-amber-500" aria-hidden="true" />
                          <span>{poi.rating ? poi.rating.toFixed(1) : "-"}</span>
                          <span className="text-slate-600 text-[11px] font-normal">
                            ({poi.user_rating_count})
                          </span>
                        </div>
                      </div>

                      <h4 className="text-[13.5px] font-bold text-slate-900 leading-snug">
                        {poi.name}
                      </h4>

                      <p className="text-[11.5px] text-slate-600 truncate">
                        {poi.formatted_address || "Kota Bogor"}
                      </p>

                      <div className="flex items-center justify-between text-[11.5px] text-slate-600 pt-1.5 border-t border-slate-100">
                        <span className="capitalize">{poi.primary_type.replace(/_/g, " ")}</span>
                        {poi.distance_meters !== null && (
                          <span className="font-mono font-semibold text-accent tabular-nums">
                            {Math.round(poi.distance_meters)}m
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleStartScan();
            }}
            className="flex flex-col gap-5"
          >
            <div>
              <h3 className="font-display text-[17px] font-bold tracking-tight text-slate-900 leading-snug">
                Mode Pencarian &amp; Scan Spasial
              </h3>
              <p className="text-[13px] text-slate-600 leading-relaxed mt-1">
                Tentukan target koordinat di Kota Bogor untuk memindai 4 kuadran kompetitor secara real-time.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-soft border border-accent-border text-[11px] font-bold text-accent tabular-nums">
                    1
                  </span>
                  <span className="text-[13px] font-bold text-slate-900">Titik Target Lokasi</span>
                </div>
                <button
                  type="button"
                  onClick={onTogglePickLocation}
                  aria-pressed={isPickingLocation}
                  className={cn(
                    "inline-flex items-center gap-1.5 text-[12px] font-semibold px-3 py-1.5 rounded-xl active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1",
                    isPickingLocation
                      ? "bg-amber-600 text-white hover:bg-amber-700"
                      : pickedPoint
                      ? "bg-white text-slate-800 border border-slate-300 hover:bg-slate-100"
                      : "bg-accent text-white hover:bg-accent-hover"
                  )}
                >
                  {isPickingLocation ? (
                    <>
                      <MapPin className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>Klik di Peta…</span>
                    </>
                  ) : (
                    <>
                      <Crosshair className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                      <span>{pickedPoint ? "Ubah Titik" : "Pilih di Peta"}</span>
                    </>
                  )}
                </button>
              </div>

              {pickedPoint ? (
                <div className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2 text-[12px]">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">Koordinat Terpilih</p>
                    <p className="text-slate-600 font-mono tabular-nums text-[11.5px] mt-0.5">
                      {pickedPoint[0].toFixed(5)}, {pickedPoint[1].toFixed(5)}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-tier-success-bg text-tier-success-text font-semibold text-[11px] shrink-0">
                    <Check className="h-3 w-3" strokeWidth={2.5} aria-hidden="true" />
                    Aktif
                  </span>
                </div>
              ) : (
                <p className="text-[12px] text-slate-600 leading-relaxed">
                  Belum ada titik yang dipilih. Klik <strong className="font-semibold text-slate-800">Pilih di Peta</strong> lalu klik lokasi target pada peta Kota Bogor.
                </p>
              )}
            </div>

            <fieldset className="flex flex-col gap-2.5">
              <legend className="flex items-center gap-2 text-[13px] font-bold text-slate-900 mb-2">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-soft border border-accent-border text-[11px] font-bold text-accent tabular-nums">
                  2
                </span>
                <span>Sektor Usaha</span>
              </legend>
              <div role="radiogroup" aria-label="Sektor Usaha" className="grid grid-cols-1 gap-2">
                {SECTOR_OPTIONS.map((item) => {
                  const Icon = item.icon;
                  const isSelected = sector === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSector(item.id)}
                      className={cn(
                        "flex items-center gap-3 p-3 rounded-xl border text-left active:scale-[0.98] transition-[border-color,background-color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                        isSelected
                          ? "border-accent bg-accent-soft/60 ring-1 ring-inset ring-accent/20"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                          isSelected
                            ? "bg-accent text-white"
                            : "bg-slate-100 text-slate-700"
                        )}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="block text-[13px] font-bold text-slate-900">
                          {item.title}
                        </span>
                        <span className="block text-[11.5px] text-slate-600 mt-0.5">
                          {item.desc}
                        </span>
                      </div>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                          isSelected
                            ? "border-accent bg-accent text-white"
                            : "border-slate-300 bg-white"
                        )}
                      >
                        {isSelected && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <label htmlFor="radius-buffer-slider" className="flex items-center gap-2 font-bold text-slate-900">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-soft border border-accent-border text-[11px] font-bold text-accent tabular-nums">
                    3
                  </span>
                  <span>Radius Buffer</span>
                </label>
                <span className="font-mono text-[12.5px] font-bold text-accent tabular-nums">
                  {(radius / 1000).toFixed(1)} km ({radius.toLocaleString("id-ID")}m)
                </span>
              </div>

              <input
                id="radius-buffer-slider"
                type="range"
                min={500}
                max={3000}
                step={250}
                value={radius}
                aria-valuetext={`${(radius / 1000).toFixed(1)} kilometer (${radius} meter)`}
                onChange={(e) => onRadiusChange(Number(e.target.value))}
                className="w-full accent-[#1A49C6] cursor-pointer h-2 bg-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              />

              <div className="grid grid-cols-4 gap-1.5">
                {RADIUS_PRESETS.map((preset) => {
                  const isActive = radius === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onRadiusChange(preset.value)}
                      className={cn(
                        "rounded-lg border py-1 text-[11px] font-mono font-semibold tabular-nums transition-[background-color,border-color,color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                        isActive
                          ? "bg-accent-soft border-accent-border text-accent"
                          : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="business-plan-title" className="flex items-center gap-2 text-[13px] font-bold text-slate-900">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-soft border border-accent-border text-[11px] font-bold text-accent tabular-nums">
                  4
                </span>
                <span>Judul Rencana Usaha</span>
              </label>
              <input
                id="business-plan-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Kedai Kopi Pajajaran"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-[13px] text-slate-900 placeholder:text-slate-500 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[12px] font-medium"
              >
                {errorMsg}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <button
                type="submit"
                disabled={loading || !pickedPoint}
                className={cn(
                  "w-full py-3 px-4 rounded-2xl font-semibold text-[14px] flex items-center justify-center gap-2 transition-[background-color,color,border-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                  loading || !pickedPoint
                    ? "bg-slate-100 text-slate-600 border border-slate-300 cursor-not-allowed"
                    : "bg-accent text-white hover:bg-accent-hover active:scale-[0.98]"
                )}
              >
                {loading ? (
                  <>
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-slate-500 border-t-transparent" />
                    <span>Memindai 4 Kuadran…</span>
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span>Mulai Scan 4 Kuadran</span>
                  </>
                )}
              </button>

              {!pickedPoint && !loading && (
                <p className="text-center text-[11.5px] text-slate-600">
                  Pilih titik target di peta pada langkah 1 untuk mengaktifkan scan.
                </p>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
