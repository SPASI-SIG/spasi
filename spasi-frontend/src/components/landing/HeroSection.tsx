"use client";

import {
  Layers,
  Sparkles,
  Compass,
  Building2,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { KineticArrowButton } from "./KineticArrowButton";
import { DitheredSpatialCanvas } from "./DitheredSpatialCanvas";
import { BlueHourPrism } from "./BlueHourPrism";
import { WordFadeIn } from "@/components/magicui/WordFadeIn";
import { BlurFade } from "@/components/magicui/BlurFade";

const HERO_PRISM_STOPS = [
  "#22265E",
  "#2A3378",
  "#3B4EA8",
  "#5766C4",
  "#7785DE",
  "#9BA5E9",
  "#BCC4F1",
  "#DFE4FA",
  "#F8FAFC",
];

export function HeroSection() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      className="relative overflow-hidden pt-60 pb-28 sm:pt-64 sm:pb-32 lg:pt-[272px] lg:pb-36"
      style={{
        background:
          "linear-gradient(to bottom, #22265E 0%, #22265E 38%, #2A3378 48%, #3B4EA8 58%, #5766C4 68%, #7785DE 78%, #9BA5E9 86%, #BCC4F1 92%, #DFE4FA 96%, #F8FAFC 100%)",
      }}
    >
      <BlueHourPrism
        className="[mask-image:linear-gradient(to_bottom,#000_50%,rgba(0,0,0,0.6)_75%,transparent_100%)]"
        opacity={0.88}
        speed={30}
        stops={HERO_PRISM_STOPS}
      />

      <div
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-64 z-0"
        style={{
          background:
            "linear-gradient(to bottom, rgba(248,250,252,0) 0%, rgba(248,250,252,0.06) 20%, rgba(248,250,252,0.18) 40%, rgba(248,250,252,0.38) 60%, rgba(248,250,252,0.65) 78%, rgba(248,250,252,0.88) 90%, rgba(248,250,252,0.98) 96%, rgba(248,250,252,1) 100%)",
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1800px] px-6 sm:px-12 lg:px-20">
        <div className="mx-auto max-w-6xl text-center">
          <h1 className="text-balance font-display text-3xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl xl:text-[66px] leading-[1.12]">
            <WordFadeIn words="Validasi Lokasi Bisnis Tanpa Spekulasi" viewportMargin="0px" />
          </h1>

          <BlurFade delay={0.2} viewportMargin="0px">
            <p className="mt-8 sm:mt-10 mx-auto max-w-3xl text-balance font-sans text-base leading-relaxed text-blue-100/90 sm:text-xl lg:text-2xl">
              Validasi potensi pasar, peta kompetitor, dan estimasi kelayakan lokasi fisik usaha Anda
              dalam hitungan detik.
            </p>

            <div className="mt-12 sm:mt-14 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <KineticArrowButton href="/register" size="lg" className="w-full sm:w-auto">
                Mulai Analisis Lokasi
              </KineticArrowButton>
              <a
                href="#metodologi"
                className="inline-flex w-full items-center justify-center rounded-full bg-white/10 px-7 py-3.5 text-base font-medium text-white backdrop-blur-sm transition-colors duration-150 hover:bg-white/20 sm:w-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                <span>Pelajari Cara Kerja</span>
              </a>
            </div>
          </BlurFade>
        </div>

        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 24, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.85,
            delay: shouldReduceMotion ? 0 : 0.25,
            ease: [0.16, 1, 0.3, 1],
          }}
          className="mx-auto mt-16 sm:mt-20 lg:mt-24 w-full max-w-6xl xl:max-w-7xl"
        >
          <div className="w-full overflow-hidden rounded-2xl bg-white border border-slate-200/80 aspect-auto lg:aspect-[16/9] flex flex-col">
            <div className="flex h-11 sm:h-12 shrink-0 items-center justify-between border-b border-slate-200/80 bg-slate-100/70 px-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <div className="ml-4 hidden sm:flex items-center gap-2 text-xs text-slate-600">
                  <Compass className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-mono text-[11px] text-slate-600">
                    spasi.app/home?id=anls-9921-bogor
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="hidden sm:inline-block rounded-full bg-white px-3 py-1 font-mono text-[11px] text-slate-600 tabular-nums border border-slate-200">
                  LAT: -6.5971 &bull; LNG: 106.8060
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold text-accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                  Sesi Aktif
                </span>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 lg:grid-cols-12 min-h-0">
              <div className="relative min-h-[420px] sm:min-h-[480px] lg:min-h-0 bg-slate-100 p-5 sm:p-6 lg:col-span-7 flex flex-col justify-between overflow-hidden">
                <div className="absolute inset-0 bg-[#f4f3f0]">
                  <svg
                    className="absolute inset-0 h-full w-full stroke-slate-300"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <pattern
                        id="grid-roads-wide"
                        width="140"
                        height="140"
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d="M 140 0 L 0 0 0 140"
                          fill="none"
                          stroke="rgba(226, 232, 240, 0.9)"
                          strokeWidth="2"
                        />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#grid-roads-wide)" />
                    <path
                      d="M -50 180 Q 200 120, 500 240 T 1100 160"
                      fill="none"
                      stroke="#cbd5e1"
                      strokeWidth="8"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 280 -20 Q 320 220, 290 580"
                      fill="none"
                      stroke="#cbd5e1"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />
                    <path
                      d="M 100 500 L 550 60"
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="5"
                    />
                    <path
                      d="M 30 100 L 500 420"
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="4"
                    />
                  </svg>

                  <DitheredSpatialCanvas className="opacity-75" />

                  <div
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent/30 bg-accent/10 pointer-events-none"
                    style={{ width: "290px", height: "290px" }}
                  >
                    <div className="absolute top-2 left-1/2 -translate-x-1/2 rounded-full bg-white border border-slate-200 px-2.5 py-0.5 text-[10px] font-semibold text-accent tabular-nums">
                      Radius Buffer: 1.000m
                    </div>
                  </div>

                  <div className="group/pin absolute left-[38%] top-[34%] -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-white shadow-sm transition-transform duration-150 group-hover/pin:scale-125">
                      C
                    </span>
                    <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/pin:flex items-center whitespace-nowrap rounded-md bg-slate-900/95 px-2 py-0.5 text-[10px] font-medium text-white shadow-md backdrop-blur-sm">
                      Kompetitor: Kedai Kopi (180m)
                    </div>
                  </div>
                  <div className="group/pin absolute left-[58%] top-[62%] -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white ring-2 ring-white shadow-sm transition-transform duration-150 group-hover/pin:scale-125">
                      C
                    </span>
                    <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/pin:flex items-center whitespace-nowrap rounded-md bg-slate-900/95 px-2 py-0.5 text-[10px] font-medium text-white shadow-md backdrop-blur-sm">
                      Kompetitor: Fast Food (420m)
                    </div>
                  </div>
                  <div className="group/pin absolute left-[44%] top-[66%] -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white ring-2 ring-white shadow-sm transition-transform duration-150 group-hover/pin:scale-125">
                      F
                    </span>
                    <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/pin:flex items-center whitespace-nowrap rounded-md bg-slate-900/95 px-2 py-0.5 text-[10px] font-medium text-white shadow-md backdrop-blur-sm">
                      Fasum: Halte Transpakuan (250m)
                    </div>
                  </div>
                  <div className="group/pin absolute left-[64%] top-[40%] -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white ring-2 ring-white shadow-sm transition-transform duration-150 group-hover/pin:scale-125">
                      T
                    </span>
                    <div className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/pin:flex items-center whitespace-nowrap rounded-md bg-slate-900/95 px-2 py-0.5 text-[10px] font-medium text-white shadow-md backdrop-blur-sm">
                      Transit: Stasiun Bogor (1.2km)
                    </div>
                  </div>

                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                    <div className="relative flex items-center justify-center">
                      <span className="absolute h-9 w-9 animate-ping rounded-full bg-accent-light opacity-25" />
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white ring-4 ring-white">
                        <Building2 className="h-5 w-5" />
                      </div>
                    </div>
                    <div className="mt-2 rounded-xl bg-white border border-slate-200/80 px-3 py-1.5 text-center backdrop-blur-sm">
                      <p className="font-display text-[10px] font-bold tracking-wide text-slate-900 leading-tight">
                        Target: Kafe &amp; Eatery
                      </p>
                      <p className="font-mono text-[9px] text-slate-500 tabular-nums">
                        Jl. Pajajaran, Bogor Timur
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
                  <div className="rounded-xl bg-white/95 border border-slate-200/60 px-4 py-2 backdrop-blur-md">
                    <div className="flex items-center gap-4 text-[11px] font-medium text-slate-700">
                      <span className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-accent" />
                        Target Lokasi
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-rose-500" />
                        Kompetitor (12)
                      </span>
                      <span className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                        Fasum (8)
                      </span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-white/95 border border-slate-200/60 px-3 py-2 text-[11px] font-mono font-medium text-slate-600 backdrop-blur-md">
                    Buffer 1.000m
                  </div>
                </div>

                <div className="absolute right-4 top-16 z-10 hidden sm:flex flex-col rounded-lg bg-white/95 border border-slate-200/60 backdrop-blur-md overflow-hidden text-slate-700">
                  <div className="flex h-7 w-7 items-center justify-center font-bold text-xs select-none">
                    +
                  </div>
                  <div className="h-px w-full bg-slate-200" />
                  <div className="flex h-7 w-7 items-center justify-center font-bold text-xs select-none">
                    &minus;
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-500">
                  <span className="rounded-lg bg-white/80 border border-slate-200/60 px-2.5 py-1 backdrop-blur-sm">
                    Peta Geospasial Real-Time
                  </span>
                  <span className="rounded-lg bg-white/80 border border-slate-200/60 px-2.5 py-1 font-mono tabular-nums backdrop-blur-sm">
                    Status: Terverifikasi
                  </span>
                </div>
              </div>

              <div className="bg-white p-6 sm:p-7 lg:p-8 lg:col-span-5 flex flex-col justify-between gap-5 sm:gap-6 overflow-hidden">
                <div>
                  <div className="flex items-center justify-between pb-3 sm:pb-4 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-accent" />
                      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Hasil Analisis
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                      Sangat Layak
                    </span>
                  </div>

                  <div className="mt-4 flex items-baseline justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-500">Potential Score</p>
                      <p className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 tabular-nums">
                        84.5<span className="text-xl sm:text-2xl font-bold text-slate-400">%</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <TrendingUp className="h-3.5 w-3.5" />
                        Peringkat 1/10
                      </span>
                      <p className="text-[11px] text-slate-500">Indeks Kelayakan Wilayah</p>
                    </div>
                  </div>

                  <div className="mt-5 sm:mt-6 space-y-3 sm:space-y-3.5">
                    <div className="group/metric">
                      <div className="flex justify-between text-xs font-medium text-slate-700">
                        <span className="transition-colors group-hover/metric:text-accent">Akses Fasilitas Umum (250m)</span>
                        <span className="font-mono tabular-nums text-slate-900 font-semibold">0.92</span>
                      </div>
                      <div className="mt-1.5 h-1.5 sm:h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-accent-light to-accent transition-all duration-300 group-hover/metric:brightness-110" style={{ width: "92%" }} />
                      </div>
                    </div>
                    <div className="group/metric">
                      <div className="flex justify-between text-xs font-medium text-slate-700">
                        <span className="transition-colors group-hover/metric:text-accent">Potensi Pejalan Kaki (Kepadatan POI)</span>
                        <span className="font-mono tabular-nums text-slate-900 font-semibold">0.85</span>
                      </div>
                      <div className="mt-1.5 h-1.5 sm:h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-accent-light to-accent transition-all duration-300 group-hover/metric:brightness-110" style={{ width: "85%" }} />
                      </div>
                    </div>
                    <div className="group/metric">
                      <div className="flex justify-between text-xs font-medium text-slate-700">
                        <span className="transition-colors group-hover/metric:text-slate-900">Toleransi Kompetitor (12 Unit)</span>
                        <span className="font-mono tabular-nums text-slate-900 font-semibold">0.76</span>
                      </div>
                      <div className="mt-1.5 h-1.5 sm:h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-slate-400 to-slate-500 transition-all duration-300 group-hover/metric:brightness-110" style={{ width: "76%" }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200/60 p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-accent" />
                      <span className="font-display text-xs sm:text-sm font-bold text-slate-900">
                        Konsultan Bisnis Virtual
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-slate-500">
                      <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                      Data Akurat
                    </span>
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                    &ldquo;Skor <strong>84.5% (Sangat Layak)</strong>. Akses fasilitas 250m sangat baik.
                    Rekomendasi: siapkan diferensiasi menu terhadap 12 kompetitor terdekat.&rdquo;
                  </p>

                  <div className="mt-3.5 flex flex-wrap gap-2">
                    <span className="rounded-full bg-white border border-slate-200/80 px-2.5 py-1 font-mono text-[10px] text-slate-700 tabular-nums">
                      fasum: 250m
                    </span>
                    <span className="rounded-full bg-white border border-slate-200/80 px-2.5 py-1 font-mono text-[10px] text-slate-700 tabular-nums">
                      kompetitor: 12
                    </span>
                    <span className="rounded-full bg-white border border-slate-200/80 px-2.5 py-1 font-mono text-[10px] text-slate-700 tabular-nums">
                      traffic: tinggi
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-2 text-[10px] font-mono text-slate-400">
                    <span>Rekomendasi: AI Cerdas</span>
                    <span>Validasi Data Nyata 100%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
