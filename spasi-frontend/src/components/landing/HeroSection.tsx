"use client";

import Image from "next/image";
import { Compass } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { KineticArrowButton } from "./KineticArrowButton";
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
          <div className="w-full overflow-hidden rounded-2xl bg-white border border-slate-200/80 aspect-[4/3] sm:aspect-[16/9] flex flex-col">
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
                    spasi.app/home?id=anls-stc-0005
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="hidden sm:inline-block rounded-full bg-white px-3 py-1 font-mono text-[11px] text-slate-600 tabular-nums border border-slate-200">
                  LAT: -6.6024 &bull; LNG: 106.8077
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold text-accent">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                  Sesi Aktif
                </span>
              </div>
            </div>

            <div className="relative flex-1 min-h-0 bg-slate-100">
              <Image
                src="/images/landing/hero-workspace.webp"
                alt="Antarmuka ruang kerja SPASI menampilkan detail skor kelayakan lokasi 84,5/100 Sangat Layak untuk Kafe Kopi Susu di Jl. Pajajaran beserta peta radius buffer Kota Bogor."
                fill
                priority
                sizes="(max-width: 1280px) 100vw, 1280px"
                className="object-cover object-left-top"
              />
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
