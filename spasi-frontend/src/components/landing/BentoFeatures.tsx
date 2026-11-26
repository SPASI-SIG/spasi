"use client";

import Image from "next/image";
import { WordFadeIn } from "@/components/magicui/WordFadeIn";
import { BlurFade } from "@/components/magicui/BlurFade";

interface FeatureRow {
  id: string;
  title: string;
  descriptionPrimary: string;
  descriptionSecondary: string;
  reverseLayout: boolean;
  imageSrc: string;
  imageAlt: string;
}

const FEATURES: FeatureRow[] = [
  {
    id: "mapping",
    title: "Pemetaan Jangkauan Pasar Real-Time",
    descriptionPrimary:
      "Tentukan titik lokasi rencana bisnis Anda pada peta interaktif dan evaluasi jangkauan pasar konsumen secara presisi. Sistem memetakan radius area tangkapan konsumen mulai dari zona pejalan kaki terdekat hingga aksesibilitas kendaraan bermotor.",
    descriptionSecondary:
      "Dapatkan pemahaman utuh mengenai kepadatan aktivitas ekonomi, jalur lalu lintas utama, dan konsentrasi target pasar di sekitar lokasi pilihan tanpa perlu survei lapangan manual yang memakan waktu berminggu-minggu.",
    reverseLayout: false,
    imageSrc: "/images/landing/feature-mapping.webp",
    imageAlt:
      "Antarmuka Ruang Analisis Spasial SPASI menampilkan pemilihan titik target lokasi dan radius buffer 1,0 km pada peta Kota Bogor.",
  },
  {
    id: "scoring",
    title: "Kalkulasi Skor Kelayakan Lokasi",
    descriptionPrimary:
      "Hilangkan keraguan dan spekulasi dalam memilih tempat usaha dengan matriks kelayakan yang terukur objektif. Algoritma cerdas mengevaluasi parameter saturasi kompetitor, kemudahan akses transportasi, serta keberadaan fasilitas publik penunjang.",
    descriptionSecondary:
      "Hasil perhitungan disajikan dalam bentuk skor potensi terpadu dan peringkat kelayakan wilayah, memberikan landasan empiris yang kuat sebelum Anda memutuskan menandatangani kontrak sewa tempat usaha.",
    reverseLayout: true,
    imageSrc: "/images/landing/feature-scoring.webp",
    imageAlt:
      "Hasil kalkulasi skor kelayakan lokasi 84,5% Sangat Layak beserta pembobotan kriteria SPK dan sebaran 4 kuadran kompetitor di SPASI.",
  },
  {
    id: "consultant",
    title: "Konsultan Bisnis Berbasis Konteks Nyata",
    descriptionPrimary:
      "Dapatkan wawasan strategis dan saran bisnis yang dirancang khusus untuk karakteristik lokasi Anda. Asisten cerdas menganalisis dinamika lingkungan sekitar untuk merekomendasikan diferensiasi produk, strategi penentuan harga, dan jam operasional optimal.",
    descriptionSecondary:
      "Setiap rekomendasi yang diberikan berakar sepenuhnya pada data spasial nyata dari radius usaha yang Anda tentukan, menjamin strategi bisnis yang realistis, aplikatif, dan bebas dari asumsi tak berdasar.",
    reverseLayout: false,
    imageSrc: "/images/landing/feature-consultant.webp",
    imageAlt:
      "Konsultan AI Geospasial SPASI memberikan analisis kompetitor terdekat dan rekomendasi strategi bisnis berbasis konteks lokasi nyata.",
  },
  {
    id: "reporting",
    title: "Ringkasan Evaluasi Siap Presentasi",
    descriptionPrimary:
      "Ubah data spasial yang kompleks menjadi dokumen laporan eksekutif yang elegan dan terstruktur rapi. Seluruh indikator kelayakan, visualisasi peta, dan rekomendasi aksi nyata dapat diunduh dalam hitungan detik.",
    descriptionSecondary:
      "Gunakan berkas evaluasi komprehensif ini untuk mempresentasikan rencana ekspansi bisnis Anda kepada mitra strategis, investor, perbankan, maupun pemangku kepentingan dengan keyakinan penuh.",
    reverseLayout: true,
    imageSrc: "/images/landing/feature-reporting.webp",
    imageAlt:
      "Panel Ringkasan Portofolio SPASI menampilkan skor rata-rata, distribusi kelayakan, sebaran sektor, dan titik lokasi pada peta.",
  },
];

export function BentoFeatures() {
  return (
    <section id="solusi" className="bg-white py-24 sm:py-32 lg:py-40 render-deferred">
      <div className="mx-auto w-full max-w-[1800px] px-6 sm:px-12 lg:px-20">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-slate-900 leading-tight">
            <WordFadeIn words="Analisis Spasial Komprehensif" />
          </h2>
          <BlurFade delay={0.15}>
            <p className="mt-5 font-sans text-base text-slate-600 sm:text-lg leading-relaxed">
              Empat pilar analisis cerdas untuk memvalidasi kelayakan fisik usaha Anda secara objektif
              dan terukur.
            </p>
          </BlurFade>
        </div>

        <div className="mt-20 space-y-20 sm:mt-24 sm:space-y-28 lg:mt-32 lg:space-y-36">
          {FEATURES.map((feature) => (
            <BlurFade
              key={feature.id}
              duration={1.1}
              yOffset={28}
              blur="10px"
              delay={0.1}
            >
              <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-16 xl:gap-20">
                <div
                  className={`lg:col-span-5 ${
                    feature.reverseLayout ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  <div className="max-w-xl">
                    <h3 className="font-display text-xl sm:text-2xl lg:text-3xl font-bold tracking-wide text-slate-900 leading-tight">
                      {feature.title}
                    </h3>
                    <p className="mt-5 font-sans text-base leading-relaxed text-slate-600 sm:text-lg">
                      {feature.descriptionPrimary}
                    </p>
                    <p className="mt-4 font-sans text-base leading-relaxed text-slate-600 sm:text-lg">
                      {feature.descriptionSecondary}
                    </p>
                  </div>
                </div>

                <div
                  className={`lg:col-span-7 ${
                    feature.reverseLayout ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <div className="relative mx-auto w-full max-w-[800px] aspect-[4/3] overflow-hidden rounded-3xl bg-slate-100 border border-slate-200/80">
                    <Image
                      src={feature.imageSrc}
                      alt={feature.imageAlt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 800px"
                      className="object-cover object-left-top"
                    />
                  </div>
                </div>
              </div>
            </BlurFade>
          ))}
        </div>
      </div>
    </section>
  );
}
