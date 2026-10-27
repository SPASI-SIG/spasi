"use client";

import { PanelHero } from "./PanelHero";

export interface AnalisisContentProps {
  onClose?: () => void;
}

interface FeaturePreview {
  title: string;
  description: string;
}

const FEATURES: FeaturePreview[] = [
  {
    title: "Preset Sektor Usaha",
    description: "Matriks pembobotan parameter adaptif untuk sektor Kuliner (FnB), Ritel, dan Jasa komersial.",
  },
  {
    title: "Geocoding & Penentu Koordinat",
    description: "Pencarian alamat terintegrasi dan pin-dropper interaktif langsung pada kanvas spasial aktif.",
  },
  {
    title: "Slider Buffer Radius",
    description:
      "Simulasi jangkauan catchment area pejalan kaki dan kendaraan bermotor mulai dari 500m hingga 3.000m.",
  },
  {
    title: "Layer Indikator & POI",
    description:
      "Visualisasi kepadatan kompetitor, titik keramaian, generator lalu lintas, dan fasilitas pendukung.",
  },
];

export function AnalisisContent({ onClose }: AnalisisContentProps) {
  return (
    <div className="flex flex-col relative min-h-full">
      <PanelHero
        eyebrow="Ruang Kerja"
        title="Ruang Analisis Spasial"
        onClose={onClose ?? (() => {})}
        className="h-[190px] shrink-0"
      />

      <div className="relative -mt-7 z-10 w-full rounded-t-[32px] bg-white shadow-floating border-t border-slate-100 flex flex-col gap-6 px-7 pt-8 pb-14 panel-stagger">
        <h3 className="font-display text-[18px] font-bold text-slate-900 leading-tight">
          Parameter Evaluasi
        </h3>
        <p className="text-[14px] text-slate-500 leading-relaxed -mt-2">
          Konfigurasi multi-kriteria untuk mengevaluasi kelayakan lokasi bisnis secara objektif.
        </p>

        <ul className="mt-2 flex flex-col gap-6">
          {FEATURES.map((f) => (
            <li key={f.title} className="flex flex-col pb-5 border-b border-slate-100 last:border-b-0 last:pb-0">
              <h4 className="text-[15px] font-semibold text-slate-900 leading-snug">{f.title}</h4>
              <p className="mt-1.5 text-[14px] text-slate-500 leading-relaxed">{f.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
