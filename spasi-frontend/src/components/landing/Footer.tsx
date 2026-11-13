"use client";

import Image from "next/image";
import { KineticArrowButton } from "./KineticArrowButton";
import { WordFadeIn } from "@/components/magicui/WordFadeIn";
import { BlurFade } from "@/components/magicui/BlurFade";

export function Footer() {
  return (
    <footer className="bg-white">
      <div className="bg-slate-900 py-24 text-white sm:py-32">
        <div className="mx-auto w-full max-w-[1800px] px-6 sm:px-12 lg:px-20 text-center">
          <h2 className="mx-auto max-w-4xl text-balance font-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-white leading-tight">
            <WordFadeIn words="Ambil Keputusan Lokasi Berbasis Data" />
          </h2>
          <BlurFade delay={0.15}>
            <p className="mx-auto mt-6 max-w-2xl text-balance font-sans text-base leading-relaxed text-slate-300 sm:text-lg">
              Eliminasi risiko investasi fisik dengan analisis geospasial empiris dan rekomendasi cerdas.
            </p>
            <div className="mt-12 flex justify-center">
              <KineticArrowButton href="/register" size="lg" className="w-full sm:w-auto">
                Daftar &amp; Mulai Analisis
              </KineticArrowButton>
            </div>
          </BlurFade>
        </div>
      </div>

      <div className="mx-auto w-full max-w-[1800px] px-6 py-20 sm:px-12 lg:px-20">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 md:gap-12">
          <div className="flex items-center">
            <Image
              src="/images/spasi-logo.webp"
              alt="Logo SPASI — Pintar Lokasi Raih Potensi"
              width={320}
              height={140}
              className="h-16 sm:h-20 lg:h-24 w-auto object-contain mix-blend-multiply"
            />
          </div>

          <div className="space-y-4">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-slate-900">
              Navigasi Platform
            </p>
            <ul className="flex flex-wrap items-center gap-x-8 gap-y-3 text-sm text-slate-600">
              <li>
                <a href="#solusi" className="hover:text-blue-600 transition-colors">
                  Fitur Unggulan
                </a>
              </li>
              <li>
                <a href="#metodologi" className="hover:text-blue-600 transition-colors">
                  Tiga Langkah Mudah
                </a>
              </li>
              <li>
                <a href="#sektor-usaha" className="hover:text-blue-600 transition-colors">
                  Sektor Bisnis
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-blue-600 transition-colors">
                  Tanya Jawab (FAQ)
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-20 flex flex-col items-center justify-between pt-6 sm:flex-row text-xs text-slate-500">
          <p>
            &copy; {new Date().getFullYear()} SPASI
          </p>
          <p className="mt-2 sm:mt-0 font-mono text-[11px]">
            Platform Analisis Geospasial Komersial
          </p>
        </div>
      </div>
    </footer>
  );
}
