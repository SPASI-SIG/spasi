"use client";

import * as Accordion from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import { WordFadeIn } from "@/components/magicui/WordFadeIn";
import { BlurFade } from "@/components/magicui/BlurFade";

interface FaqItem {
  id: string;
  number: string;
  question: string;
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    id: "faq-1",
    number: "01",
    question: "Bagaimana SPASI menjamin data lokasi selalu akurat dan terkini?",
    answer:
      "SPASI mengakses basis data geospasial real-time setiap kali Anda menentukan titik koordinat atau mengubah radius area. Sistem tidak mengandalkan database statis yang berisiko usang, sehingga fasilitas baru, akses jalan, dan titik kompetitor langsung terekam dalam kalkulasi secara presisi.",
  },
  {
    id: "faq-2",
    number: "02",
    question: "Bagaimana sistem menjamin rekomendasi bisnis tetap realistis dan dapat dipercaya?",
    answer:
      "Asisten cerdas SPASI diikat secara ketat hanya pada data nyata yang terukur dari radius lokasi aktif: sebaran kompetitor, jarak fasilitas publik, dan kemudahan akses. Jika data di suatu wilayah belum memadai, sistem secara transparan memberikan notifikasi peringatan, bukan menghasilkan estimasi spekulatif.",
  },
  {
    id: "faq-3",
    number: "03",
    question: "Bagaimana cara menentukan radius analisis yang tepat untuk usaha saya?",
    answer:
      "SPASI menyediakan rentang radius fleksibel mulai dari 500 meter hingga 3.000 meter. Untuk usaha kuliner mikro pejalan kaki disarankan radius 500m–1.000m. Untuk ritel minimarket dan gerai belanja kendaraan disarankan 1.000m–2.000m, dan untuk jasa khusus dengan area tangkapan luas dapat menjangkau hingga 3.000m.",
  },
  {
    id: "faq-4",
    number: "04",
    question: "Apakah saya membutuhkan keahlian teknis pemetaan untuk menggunakan SPASI?",
    answer:
      "Tidak sama sekali. SPASI dirancang dengan antarmuka yang sangat intuitif untuk menyederhanakan analisis spasial bagi pelaku usaha pemula. Cukup cari alamat atau tandai titik pada peta, dan sistem akan mengolah seluruh kalkulasi secara otomatis dalam hitungan detik.",
  },
  {
    id: "faq-5",
    number: "05",
    question: "Format dokumen apa saja yang dapat diunduh setelah analisis selesai?",
    answer:
      "Setelah evaluasi lokasi selesai, Anda dapat mengunduh dokumen laporan ringkasan dalam format PDF siap presentasi untuk mitra bisnis maupun berkas spreadsheet Excel berisi rincian indikator untuk kebutuhan audit finansial.",
  },
];

export function FaqSection() {
  return (
    <section id="faq" className="bg-slate-50 py-24 sm:py-32 lg:py-40 render-deferred">
      <div className="mx-auto w-full max-w-[1800px] px-6 sm:px-12 lg:px-20">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-wide text-slate-900 leading-tight">
            <WordFadeIn words="Transparansi Metodologi & Sistem" />
          </h2>
          <BlurFade delay={0.15}>
            <p className="mt-5 font-sans text-base text-slate-600 sm:text-lg leading-relaxed">
              Jawaban lengkap seputar akurasi data geospasial, model evaluasi cerdas, dan validitas
              skor lokasi.
            </p>
          </BlurFade>
        </div>

        <BlurFade delay={0.2} className="mx-auto mt-16 max-w-4xl lg:mt-20">
          <Accordion.Root type="single" collapsible className="space-y-4">
            {FAQS.map((faq) => (
              <Accordion.Item
                key={faq.id}
                value={faq.id}
                className="group overflow-hidden rounded-2xl bg-white transition-colors duration-200 data-[state=open]:bg-blue-600"
              >
                <Accordion.Header className="flex">
                  <Accordion.Trigger className="flex flex-1 items-center justify-between p-6 sm:p-7 text-left font-sans focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600">
                    <div className="flex items-center gap-4 sm:gap-6 pr-4">
                      <span className="font-mono text-xs font-bold text-slate-400 group-data-[state=open]:text-blue-200 tabular-nums">
                        {faq.number}
                      </span>
                      <h3 className="font-sans text-base sm:text-lg font-semibold text-slate-900 group-data-[state=open]:text-white transition-colors">
                        {faq.question}
                      </h3>
                    </div>
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors duration-200 group-data-[state=open]:rotate-180 group-data-[state=open]:bg-white/20 group-data-[state=open]:text-white">
                      <ChevronDown className="h-4 w-4" />
                    </div>
                  </Accordion.Trigger>
                </Accordion.Header>

                <Accordion.Content className="overflow-hidden data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down">
                  <div className="px-6 pb-7 sm:px-7 sm:pb-8 pt-0 pl-14 sm:pl-16 text-slate-600 group-data-[state=open]:text-white/95 leading-relaxed text-sm sm:text-base font-sans">
                    <p>{faq.answer}</p>
                  </div>
                </Accordion.Content>
              </Accordion.Item>
            ))}
          </Accordion.Root>
        </BlurFade>
      </div>
    </section>
  );
}
