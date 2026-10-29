"use client";

import { useState } from "react";
import { PanelHero } from "./PanelHero";
import type { BusinessType } from "@/types/spatial";
import type { ScannedPoi, SpatialScanResult } from "@/types/scan";
import { scanService } from "@/services/scan.service";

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
}

const SECTOR_OPTIONS: { id: BusinessType; title: string; desc: string; icon: string }[] = [
  {
    id: "fnb",
    title: "Kuliner (F&B)",
    desc: "Kafe, restoran, rumah makan, dan bakery.",
    icon: "☕",
  },
  {
    id: "retail",
    title: "Ritel & Belanja",
    desc: "Minimarket, supermarket, dan toko kelontong.",
    icon: "🛒",
  },
  {
    id: "services",
    title: "Jasa & Layanan",
    desc: "Laundry, barbershop, salon, dan bengkel.",
    icon: "✂️",
  },
];

const QUADRANT_BADGES: Record<string, { label: string; bg: string; text: string }> = {
  NE: { label: "I (NE - Timur Laut)", bg: "bg-blue-100", text: "text-blue-800" },
  NW: { label: "II (NW - Barat Laut)", bg: "bg-emerald-100", text: "text-emerald-800" },
  SW: { label: "III (SW - Barat Daya)", bg: "bg-amber-100", text: "text-amber-800" },
  SE: { label: "IV (SE - Tenggara)", bg: "bg-purple-100", text: "text-purple-800" },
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
}: AnalisisContentProps) {
  const [sector, setSector] = useState<BusinessType>("fnb");
  const [title, setTitle] = useState("Rencana Bisnis Baru");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedQuadrantFilter, setSelectedQuadrantFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const handleStartScan = async () => {
    if (!pickedPoint) {
      setErrorMsg("Silakan klik titik di peta terlebih dahulu.");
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

  // Filter daftar bisnis POI yang terdeteksi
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
        className="h-[190px] shrink-0"
      />

      <div className="relative -mt-7 z-10 w-full rounded-t-[32px] bg-white shadow-floating border-t border-slate-100 flex flex-col gap-6 px-7 pt-8 pb-14 panel-stagger">
        {/* KONDISI 1: JIKA MEMBUKA DETAIL LOKASI YANG SUDAH PERNAH DI-SCAN */}
        {viewingResult ? (
          <div className="flex flex-col gap-5">
            {/* Header Hasil Scan */}
            <div className="flex items-start justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600">
                  Hasil Evaluasi 4 Kuadran
                </span>
                <h3 className="font-display text-[20px] font-bold text-slate-900 leading-tight mt-0.5">
                  {viewingResult.total_unique_points} Bisnis Terdeteksi
                </h3>
                <p className="text-[12px] text-slate-500 mt-1">
                  Total {viewingResult.total_raw_points} data ditarik ({viewingResult.total_unique_points} unik).
                </p>
              </div>

              {onBackToSearch && (
                <button
                  type="button"
                  onClick={onBackToSearch}
                  className="text-[12px] font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl border border-blue-200 transition-colors"
                >
                  + Mode Scan Baru
                </button>
              )}
            </div>

            {/* Skor Card Ringkas */}
            <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between shadow-lg">
              <div>
                <span className="text-[11px] text-slate-400 font-medium">Skor Kelayakan Lokasi</span>
                <div className="flex items-baseline gap-2 mt-0.5">
                  <span className="text-3xl font-display font-extrabold text-blue-400">
                    {viewingResult.score}%
                  </span>
                  <span className="text-sm font-semibold text-emerald-400">
                    {viewingResult.classification}
                  </span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-slate-400">Rating Rata-rata</span>
                <p className="text-lg font-bold text-amber-400 mt-0.5">
                  ⭐ {viewingResult.average_competitor_rating}
                </p>
              </div>
            </div>

            {/* Fasilitas Penunjang Sekitar (Pendidikan, Mall, Transportasi) */}
            {viewingResult.anchors && (
              <div className="flex flex-col gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-left">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Fasilitas Penunjang & Tarikan Massa
                  </span>
                  <span className="text-[10px] font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                    {viewingResult.anchors.summary.total_in_radius} Dalam Radius
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {/* Pendidikan */}
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1 text-[12px]">
                        <span>🎓</span>
                        <span className="font-bold text-slate-800 text-[11px]">Pendidikan</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {viewingResult.anchors.summary.education_in_radius} titik buffer
                      </p>
                    </div>
                    {viewingResult.anchors.summary.nearest_education && (
                      <div className="mt-2 pt-1.5 border-t border-slate-100">
                        <p className="text-[10px] font-semibold text-indigo-700 truncate">
                          {viewingResult.anchors.summary.nearest_education.name}
                        </p>
                        <span className="text-[9px] text-slate-400 font-medium">
                          {Math.round(viewingResult.anchors.summary.nearest_education.distance_meters)}m
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Mall */}
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1 text-[12px]">
                        <span>🏬</span>
                        <span className="font-bold text-slate-800 text-[11px]">Pusat Belanja</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {viewingResult.anchors.summary.mall_in_radius} titik buffer
                      </p>
                    </div>
                    {viewingResult.anchors.summary.nearest_mall && (
                      <div className="mt-2 pt-1.5 border-t border-slate-100">
                        <p className="text-[10px] font-semibold text-amber-700 truncate">
                          {viewingResult.anchors.summary.nearest_mall.name}
                        </p>
                        <span className="text-[9px] text-slate-400 font-medium">
                          {Math.round(viewingResult.anchors.summary.nearest_mall.distance_meters)}m
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Transportasi */}
                  <div className="p-2.5 rounded-xl bg-white border border-slate-200 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center gap-1 text-[12px]">
                        <span>🚆</span>
                        <span className="font-bold text-slate-800 text-[11px]">Transportasi</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {viewingResult.anchors.summary.transit_in_radius} titik buffer
                      </p>
                    </div>
                    {viewingResult.anchors.summary.nearest_transit && (
                      <div className="mt-2 pt-1.5 border-t border-slate-100">
                        <p className="text-[10px] font-semibold text-emerald-700 truncate">
                          {viewingResult.anchors.summary.nearest_transit.name}
                        </p>
                        <span className="text-[9px] text-slate-400 font-medium">
                          {Math.round(viewingResult.anchors.summary.nearest_transit.distance_meters)}m
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bar Bobot SPK Multi-Kriteria */}
                {viewingResult.score_breakdown && (
                  <div className="pt-2 border-t border-slate-200 flex flex-col gap-1.5 text-[10px]">
                    <span className="font-bold text-slate-700">Pembobotan Kriteria SPK:</span>
                    <div className="grid grid-cols-4 gap-1 text-center">
                      <div className="p-1.5 rounded-lg bg-blue-50/80 border border-blue-100">
                        <span className="block text-slate-500 font-medium">Pasar</span>
                        <span className="font-bold text-blue-700 text-[11px]">
                          {viewingResult.score_breakdown.market_score}%
                        </span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-indigo-50/80 border border-indigo-100">
                        <span className="block text-slate-500 font-medium">Pendidikan</span>
                        <span className="font-bold text-indigo-700 text-[11px]">
                          {viewingResult.score_breakdown.education_score}%
                        </span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-emerald-50/80 border border-emerald-100">
                        <span className="block text-slate-500 font-medium">Transit</span>
                        <span className="font-bold text-emerald-700 text-[11px]">
                          {viewingResult.score_breakdown.transit_score}%
                        </span>
                      </div>
                      <div className="p-1.5 rounded-lg bg-amber-50/80 border border-amber-100">
                        <span className="block text-slate-500 font-medium">Mall</span>
                        <span className="font-bold text-amber-700 text-[11px]">
                          {viewingResult.score_breakdown.mall_score}%
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Filter Tab Kuadran */}
            <div className="flex flex-col gap-2">
              <label className="text-[12px] font-bold text-slate-700">Filter Kuadran Geografis:</label>
              <div className="grid grid-cols-5 gap-1.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setSelectedQuadrantFilter("ALL")}
                  className={`py-1.5 rounded-lg border transition-all ${
                    selectedQuadrantFilter === "ALL"
                      ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  Semua ({viewingResult.total_unique_points})
                </button>
                {(["NE", "NW", "SW", "SE"] as const).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSelectedQuadrantFilter(q)}
                    className={`py-1.5 rounded-lg border transition-all ${
                      selectedQuadrantFilter === q
                        ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    {q} ({viewingResult.quadrants[q]?.raw_count ?? 0})
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama bisnis, jalan, atau tipe..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-[12px] text-slate-900 focus:outline-none focus:border-blue-600"
            />

            {/* List Bisnis Yang Terdeteksi */}
            <div className="flex flex-col gap-2.5 max-h-[380px] overflow-y-auto pr-1 scrollbar-none">
              {filteredPois.length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-xs italic bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  Tidak ada bisnis yang cocok dengan filter.
                </div>
              ) : (
                filteredPois.map((poi, idx) => {
                  const badge = QUADRANT_BADGES[poi.quadrant] || QUADRANT_BADGES.NE;
                  return (
                    <div
                      key={poi.place_id || idx}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-white hover:border-blue-300 hover:shadow-sm transition-all text-left flex flex-col gap-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badge.bg} ${badge.text}`}>
                          Kuadran {poi.quadrant}
                        </span>
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                          <span>⭐ {poi.rating ? poi.rating.toFixed(1) : "-"}</span>
                          <span className="text-slate-400 text-[10px] font-normal">
                            ({poi.user_rating_count} ulasan)
                          </span>
                        </div>
                      </div>

                      <h4 className="text-[13px] font-bold text-slate-900 leading-snug">
                        {poi.name}
                      </h4>

                      <p className="text-[11px] text-slate-500 truncate">
                        {poi.formatted_address || "Kota Bogor"}
                      </p>

                      <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1.5 border-t border-slate-100">
                        <span className="capitalize">{poi.primary_type.replace(/_/g, " ")}</span>
                        {poi.distance_meters !== null && (
                          <span className="font-semibold text-blue-600">
                            {Math.round(poi.distance_meters)}m dari target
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
          /* KONDISI 2: DEFAULT MODE PENCARIAN / SCAN BARU */
          <>
            <div>
              <h3 className="font-display text-[18px] font-bold text-slate-900 leading-tight">
                Mode Pencarian & Scan Spasial
              </h3>
              <p className="text-[13px] text-slate-500 leading-relaxed mt-1">
                Tentukan target koordinat di Kota Bogor untuk memindai 4 kuadran kompetitor secara real-time.
              </p>
            </div>

            {/* 1. Pemilihan Titik Koordinat */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-bold text-slate-800">1. Titik Target Lokasi</span>
                <button
                  type="button"
                  onClick={onTogglePickLocation}
                  className={`text-[12px] font-bold px-3 py-1.5 rounded-xl transition-all duration-150 flex items-center gap-1.5 ${
                    isPickingLocation
                      ? "bg-amber-500 text-white animate-pulse"
                      : pickedPoint
                      ? "bg-slate-200 text-slate-700 hover:bg-slate-300"
                      : "bg-blue-600 text-white hover:bg-blue-700 shadow-sm"
                  }`}
                >
                  <span>{isPickingLocation ? "📍 Klik di Peta..." : pickedPoint ? "Ubah Titik" : "🎯 Pilih di Peta"}</span>
                </button>
              </div>

              {pickedPoint ? (
                <div className="bg-white p-3 rounded-xl border border-slate-200/80 flex items-center justify-between text-[12px]">
                  <div>
                    <p className="font-semibold text-slate-900">Koordinat Terpilih</p>
                    <p className="text-slate-500 font-mono text-[11px] mt-0.5">
                      Lat: {pickedPoint[0].toFixed(5)}, Lng: {pickedPoint[1].toFixed(5)}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                    Aktif
                  </span>
                </div>
              ) : (
                <p className="text-[12px] text-slate-500 italic">
                  Belum ada titik yang dipilih. Aktifkan tombol di atas lalu klik lokasi mana saja pada peta Kota Bogor.
                </p>
              )}
            </div>

            {/* 2. Sektor Usaha */}
            <div className="flex flex-col gap-3">
              <label className="text-[13px] font-bold text-slate-800">2. Sektor Usaha</label>
              <div className="grid grid-cols-1 gap-2">
                {SECTOR_OPTIONS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSector(item.id)}
                    className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all ${
                      sector === item.id
                        ? "border-blue-600 bg-blue-50/50 shadow-sm"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <span className="text-xl">{item.icon}</span>
                    <div className="flex-1">
                      <h4 className="text-[13px] font-bold text-slate-900">{item.title}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Radius Buffer Catchment */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[13px]">
                <span className="font-bold text-slate-800">3. Radius Buffer</span>
                <span className="font-bold text-blue-600">{(radius / 1000).toFixed(1)} km ({radius}m)</span>
              </div>
              <input
                type="range"
                min={500}
                max={3000}
                step={250}
                value={radius}
                onChange={(e) => onRadiusChange(Number(e.target.value))}
                className="w-full accent-blue-600 cursor-pointer h-2 bg-slate-200 rounded-lg"
              />
              <div className="flex justify-between text-[11px] text-slate-400">
                <span>500m (Pejalan kaki)</span>
                <span>1.5km</span>
                <span>3.0km (Kendaraan)</span>
              </div>
            </div>

            {/* 4. Judul Proyek */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[13px] font-bold text-slate-800">Judul Rencana Usaha</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Kedai Kopi Pajajaran"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-[13px] text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[12px]">
                {errorMsg}
              </div>
            )}

            {/* Tombol Eksekusi Scan */}
            <button
              type="button"
              onClick={handleStartScan}
              disabled={loading || !pickedPoint}
              className={`w-full py-3.5 px-4 rounded-2xl font-bold text-[14px] text-white shadow-lg flex items-center justify-center gap-2 transition-all ${
                loading || !pickedPoint
                  ? "bg-slate-300 cursor-not-allowed shadow-none"
                  : "bg-blue-600 hover:bg-blue-700 active:scale-[0.98] shadow-blue-500/25"
              }`}
            >
              {loading ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Memindai 4 Kuadran (Google Places)...</span>
                </>
              ) : (
                <>
                  <span>⚡ Mulai Scan 4 Kuadran</span>
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
