"use client";

import { MapPin, Cpu, MessageSquareText } from "lucide-react";
import { WordFadeIn } from "@/components/magicui/WordFadeIn";
import { BlurFade } from "@/components/magicui/BlurFade";

const STEPS = [
  {
    number: "01",
    icon: MapPin,
    title: "Tentukan Titik & Jangkauan",
    description:
      "Pilih koordinat rencana usaha pada peta interaktif dan tentukan radius area pasar yang ingin dievaluasi.",
  },
  {
    number: "02",
    icon: Cpu,
    title: "Kalkulasi Skor Otomatis",
    description:
      "Sistem memproses sebaran kompetitor, kepadatan fasilitas, dan aksesibilitas untuk menghitung skor kelayakan.",
  },
  {
    number: "03",
    icon: MessageSquareText,
    title: "Rekomendasi & Strategi",
    description:
      "Dapatkan saran bisnis strategis dan panduan langkah mitigasi risiko dari konsultan cerdas berbasis data nyata.",
  },
];

export function WorkflowSection() {
  return (
    <section id="metodologi" className="bg-slate-50 py-24 sm:py-32 lg:py-36 render-deferred">
      <div className="mx-auto w-full max-w-[1800px] px-6 sm:px-12 lg:px-20">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
            <WordFadeIn words="Tiga Langkah Validasi Lokasi" />
          </h2>
          <BlurFade delay={0.15}>
            <p className="mt-5 font-sans text-base text-slate-600 sm:text-lg leading-relaxed">
              Dari penentuan titik koordinat hingga kepastian kelayakan investasi bisnis dalam hitungan
              detik.
            </p>
          </BlurFade>
        </div>

        <BlurFade delay={0.2} className="mt-16 grid grid-cols-1 divide-y divide-slate-200 md:grid-cols-3 md:divide-y-0 md:divide-x lg:mt-24">
          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="group relative flex flex-col justify-between py-8 first:pt-0 last:pb-0 md:py-4 md:px-8 lg:px-12 md:first:pl-0 md:last:pr-0"
              >
                <div>
                  <div className="flex items-center justify-between pb-6 sm:pb-8">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-slate-200/80 text-slate-400 shadow-xs transition-all duration-200 group-hover:scale-105 group-hover:border-accent-border group-hover:bg-accent-soft group-hover:text-accent">
                      <Icon className="h-6 w-6 transition-colors duration-200" />
                    </div>
                    <span className="font-display text-4xl sm:text-5xl font-bold text-slate-300 transition-colors duration-200 group-hover:text-accent">
                      {step.number}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-slate-900 leading-snug">
                      {step.title}
                    </h3>
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                      {step.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </BlurFade>
      </div>
    </section>
  );
}
