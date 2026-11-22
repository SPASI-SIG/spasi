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

const QUADRANT_DOTS: Record<string, string> = {
  NE: "bg-accent",
  NW: "bg-emerald-600",
  SW: "bg-amber-600",
  SE: "bg-purple-600",
};

const CLASSIFICATION_DARK_TEXT: Record<string, string> = {
  "Sangat Layak": "text-emerald-300",
  Layak: "text-amber-300",
  "Kurang Layak": "text-rose-300",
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
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <PanelHero
        title="Ruang Analisis Spasial"
        meta={
          viewingResult
            ? `${viewingResult.total_unique_points} bisnis terdeteksi`
            : "Pemindaian 4 kuadran kompetitor"
        }
        onClose={onClose ?? (() => {})}
      />

      <div
        tabIndex={0}
        data-lenis-prevent
        className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-none rounded-t-[28px] bg-white px-[32px] py-[16px] sm:px-[48px] sm:py-[24px] flex flex-col gap-8 focus-visible:outline-none"
      >
        {viewingResult ? (
          <div className="flex flex-col gap-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="font-display text-type-body font-semibold text-slate-900 tabular-nums">
                  {viewingResult.total_unique_points} Bisnis Terdeteksi
                </h3>
                <p className="text-type-secondary text-slate-500 mt-1">
                  Hasil evaluasi 4 kuadran di sekitar titik target
                </p>
              </div>

              {onBackToSearch && (
                <button
                  type="button"
                  onClick={onBackToSearch}
                  className="inline-flex shrink-0 items-center gap-1.5 text-type-body font-semibold text-accent hover:bg-accent hover:text-white bg-accent-soft px-3.5 py-2 rounded-xl active:scale-[0.97] transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Plus className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Scan Baru</span>
                </button>
              )}
            </div>

            <div className="p-5 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-4">
              <div>
                <span className="text-type-secondary text-slate-300 font-medium">Skor Kelayakan Lokasi</span>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <span className="text-type-header font-display font-bold text-white tabular-nums leading-none">
                    {viewingResult.score}%
                  </span>
                  <span
                    className={cn(
                      "text-type-label font-semibold",
                      CLASSIFICATION_DARK_TEXT[viewingResult.classification] ?? "text-emerald-300"
                    )}
                  >
                    {viewingResult.classification}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-type-secondary text-slate-300">Rating Rata-rata</span>
                <p className="inline-flex items-center gap-1.5 text-type-header font-display font-bold text-amber-300 mt-1 tabular-nums leading-none">
                  <Star className="h-4 w-4 fill-amber-300 text-amber-300" strokeWidth={1.75} aria-hidden="true" />
                  <span>{viewingResult.average_competitor_rating}</span>
                </p>
              </div>
            </div>

            {viewingResult.anchors && (
              <section aria-label="Fasilitas penunjang" className="flex flex-col gap-4">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="font-display text-type-body font-semibold text-slate-900">
                    Fasilitas Penunjang
                  </h4>
                  <span className="text-type-secondary text-slate-500 tabular-nums">
                    {viewingResult.anchors.summary.total_in_radius} dalam radius
                  </span>
                </div>

                <div className="flex flex-col gap-4 rounded-2xl bg-slate-50/90 px-5 py-4">
                  {[
                    {
                      label: "Edukasi",
                      count: viewingResult.anchors.summary.education_in_radius,
                      nearest: viewingResult.anchors.summary.nearest_education,
                      icon: GraduationCap,
                      iconColor: "text-indigo-700",
                    },
                    {
                      label: "Belanja",
                      count: viewingResult.anchors.summary.mall_in_radius,
                      nearest: viewingResult.anchors.summary.nearest_mall,
                      icon: Building2,
                      iconColor: "text-amber-700",
                    },
                    {
                      label: "Transit",
                      count: viewingResult.anchors.summary.transit_in_radius,
                      nearest: viewingResult.anchors.summary.nearest_transit,
                      icon: TrainFront,
                      iconColor: "text-emerald-700",
                    },
                  ].map((anchor) => {
                    const AnchorIcon = anchor.icon;
                    return (
                      <div key={anchor.label} className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <AnchorIcon
                            className={cn("h-4 w-4 shrink-0 mt-1", anchor.iconColor)}
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="text-type-body font-semibold text-slate-900">
                              {anchor.label}
                            </p>
                            {anchor.nearest && (
                              <p className="text-type-secondary text-slate-600 truncate mt-0.5">
                                Terdekat: {anchor.nearest.name}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-type-body font-semibold text-slate-900 tabular-nums">
                            {anchor.count} titik
                          </p>
                          {anchor.nearest && (
                            <p className="text-type-secondary text-slate-500 tabular-nums mt-0.5">
                              {Math.round(anchor.nearest.distance_meters)} m
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {viewingResult.score_breakdown && (
              <section aria-label="Pembobotan kriteria SPK" className="flex flex-col gap-4">
                <h4 className="font-display text-type-body font-semibold text-slate-900">
                  Pembobotan Kriteria SPK
                </h4>
                <dl className="grid grid-cols-4 gap-3 tabular-nums">
                  <div>
                    <dt className="text-type-secondary text-slate-500">Pasar</dt>
                    <dd className="mt-1 font-display text-type-header font-bold text-accent leading-none">
                      {viewingResult.score_breakdown.market_score}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-type-secondary text-slate-500">Edukasi</dt>
                    <dd className="mt-1 font-display text-type-header font-bold text-indigo-700 leading-none">
                      {viewingResult.score_breakdown.education_score}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-type-secondary text-slate-500">Transit</dt>
                    <dd className="mt-1 font-display text-type-header font-bold text-emerald-700 leading-none">
                      {viewingResult.score_breakdown.transit_score}%
                    </dd>
                  </div>
                  <div>
                    <dt className="text-type-secondary text-slate-500">Mall</dt>
                    <dd className="mt-1 font-display text-type-header font-bold text-amber-700 leading-none">
                      {viewingResult.score_breakdown.mall_score}%
                    </dd>
                  </div>
                </dl>
              </section>
            )}

            <section aria-label="Daftar kompetitor per kuadran" className="flex flex-col gap-4">
              <h4 className="font-display text-type-body font-semibold text-slate-900">
                Daftar Kompetitor
              </h4>

              <div className="grid grid-cols-5 gap-1 rounded-xl bg-slate-100 p-1 text-type-label font-semibold">
                <button
                  type="button"
                  aria-pressed={selectedQuadrantFilter === "ALL"}
                  onClick={() => setSelectedQuadrantFilter("ALL")}
                  className={cn(
                    "py-1.5 rounded-lg tabular-nums transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    selectedQuadrantFilter === "ALL"
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  )}
                >
                  Semua
                </button>
                {(["NE", "NW", "SW", "SE"] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    aria-pressed={selectedQuadrantFilter === q}
                    onClick={() => setSelectedQuadrantFilter(q)}
                    className={cn(
                      "py-1.5 rounded-lg tabular-nums transition-[color,background-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                      selectedQuadrantFilter === q
                        ? "bg-white text-accent shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    )}
                  >
                    {q} ({viewingResult.quadrants[q]?.raw_count ?? 0})
                  </button>
                ))}
              </div>

              <div className="relative">
                <label htmlFor="poi-search-input" className="sr-only">
                  Cari nama bisnis, jalan, atau tipe kompetitor
                </label>
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <input
                  id="poi-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama bisnis, jalan, atau tipe..."
                  className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-slate-200/90 bg-white text-type-body text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-col divide-y divide-slate-100 max-h-[400px] overflow-y-auto pr-1 scroll-thin">
                {filteredPois.length === 0 ? (
                  <div className="p-6 text-center text-slate-500 text-type-secondary bg-slate-50 rounded-2xl">
                    Tidak ada bisnis yang cocok dengan filter.
                  </div>
                ) : (
                  filteredPois.map((poi, idx) => {
                    const dotColor = QUADRANT_DOTS[poi.quadrant] ?? QUADRANT_DOTS.NE;
                    return (
                      <div
                        key={poi.place_id || idx}
                        className="py-4 first:pt-1 last:pb-1 text-left flex flex-col gap-1.5"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h5 className="text-type-body font-semibold text-slate-900">
                            {poi.name}
                          </h5>
                          <div className="flex items-center gap-1.5 text-type-label font-semibold text-slate-800 tabular-nums shrink-0 pt-1">
                            <Star className="h-4 w-4 fill-amber-500 text-amber-500" strokeWidth={1.75} aria-hidden="true" />
                            <span>{poi.rating ? poi.rating.toFixed(1) : "-"}</span>
                            <span className="text-slate-500 font-normal">
                              ({poi.user_rating_count})
                            </span>
                          </div>
                        </div>

                        <p className="text-type-secondary text-slate-500 truncate">
                          {poi.formatted_address || "Kota Bogor"}
                        </p>

                        <div className="flex items-center justify-between text-type-secondary text-slate-600 pt-0.5">
                          <span className="inline-flex items-center gap-2 min-w-0 truncate">
                            <span className={cn("h-2 w-2 rounded-full shrink-0", dotColor)} aria-hidden="true" />
                            <span>Kuadran {poi.quadrant}</span>
                            <span aria-hidden="true">·</span>
                            <span className="capitalize truncate">
                              {poi.primary_type.replace(/_/g, " ")}
                            </span>
                          </span>
                          {poi.distance_meters !== null && (
                            <span className="font-sans font-semibold text-type-label text-slate-800 tabular-nums shrink-0 ml-2">
                              {Math.round(poi.distance_meters)} m
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleStartScan();
            }}
            className="flex flex-col gap-8"
          >
            <div>
              <h3 className="font-display text-type-body font-semibold text-slate-900">
                Mode Pencarian &amp; Scan Spasial
              </h3>
              <p className="text-type-secondary text-slate-600 mt-1.5">
                Tentukan titik koordinat di Kota Bogor untuk memindai 4 kuadran kompetitor secara real-time.
              </p>
            </div>

            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-3">
                <span className="font-display text-type-body font-semibold text-slate-900">
                  Titik Target Lokasi
                </span>
                <button
                  type="button"
                  onClick={onTogglePickLocation}
                  aria-pressed={isPickingLocation}
                  className={cn(
                    "inline-flex items-center gap-2 text-type-body font-semibold px-3.5 py-2 rounded-xl active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1",
                    isPickingLocation
                      ? "bg-amber-600 text-white hover:bg-amber-700"
                      : pickedPoint
                      ? "bg-slate-100 text-slate-800 hover:bg-slate-200/80"
                      : "bg-accent text-white hover:bg-accent-hover"
                  )}
                >
                  {isPickingLocation ? (
                    <>
                      <MapPin className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>Klik di Peta…</span>
                    </>
                  ) : (
                    <>
                      <Crosshair className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      <span>{pickedPoint ? "Ubah Titik" : "Pilih di Peta"}</span>
                    </>
                  )}
                </button>
              </div>

              {pickedPoint ? (
                <div className="rounded-2xl bg-slate-50/90 px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-type-secondary text-slate-500">Koordinat Terpilih</p>
                    <p className="text-slate-900 font-mono tabular-nums text-type-body font-semibold mt-0.5">
                      {pickedPoint[0].toFixed(5)}, {pickedPoint[1].toFixed(5)}
                    </p>
                  </div>
                  <Check className="h-4 w-4 text-tier-success-dot shrink-0" strokeWidth={1.75} aria-hidden="true" />
                </div>
              ) : (
                <p className="text-type-secondary text-slate-600">
                  Belum ada titik dipilih. Klik <strong className="font-semibold text-slate-800">Pilih di Peta</strong> lalu klik lokasi target pada peta.
                </p>
              )}
            </div>

            <fieldset className="flex flex-col">
              <legend className="font-display text-type-body font-semibold text-slate-900 mb-3.5">
                Sektor Usaha
              </legend>
              <div role="radiogroup" aria-label="Sektor Usaha" className="grid grid-cols-1 gap-2.5">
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
                        "flex items-center gap-3.5 px-4 py-3.5 rounded-2xl text-left active:scale-[0.98] transition-[background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                        isSelected
                          ? "bg-accent-soft/85"
                          : "bg-slate-50/80 hover:bg-slate-100/90"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors",
                          isSelected
                            ? "bg-accent text-white"
                            : "bg-white text-slate-700"
                        )}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <span className="block text-type-body font-semibold text-slate-900">
                          {item.title}
                        </span>
                        <span className="block text-type-secondary text-slate-600 mt-0.5">
                          {item.desc}
                        </span>
                      </div>
                      {isSelected && (
                        <Check
                          className="h-4 w-4 shrink-0 text-accent"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="radius-buffer-slider" className="font-display text-type-body font-semibold text-slate-900">
                  Radius Buffer
                </label>
                <span className="font-sans text-type-body font-bold text-accent tabular-nums">
                  {radius < 1000
                    ? `${radius} m`
                    : `${(radius / 1000).toFixed(1).replace(".", ",")} km`}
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
                style={{
                  background: `linear-gradient(to right, #1A49C6 ${((radius - 500) / (3000 - 500)) * 100}%, #E2E8F0 ${((radius - 500) / (3000 - 500)) * 100}%)`,
                }}
                className="spasi-range w-full cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              />

              <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1">
                {RADIUS_PRESETS.map((preset) => {
                  const isActive = radius === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onRadiusChange(preset.value)}
                      className={cn(
                        "rounded-lg py-1.5 text-type-label font-sans font-semibold tabular-nums active:scale-[0.97] transition-[background-color,color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                        isActive
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      )}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <label htmlFor="business-plan-title" className="font-display text-type-body font-semibold text-slate-900">
                Judul Rencana Usaha
              </label>
              <input
                id="business-plan-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Kedai Kopi Pajajaran"
                className="w-full px-4 py-3 rounded-xl border border-slate-200/90 bg-white text-type-body text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              />
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-rose-50 text-rose-800 text-type-secondary font-medium"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !pickedPoint}
              className={cn(
                "w-full py-3.5 px-5 rounded-full font-semibold text-type-body flex items-center justify-center gap-2 transition-[background-color,color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
                loading || !pickedPoint
                  ? "bg-slate-100 text-slate-500 cursor-not-allowed"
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
                  <Zap className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  <span>Mulai Scan 4 Kuadran</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
