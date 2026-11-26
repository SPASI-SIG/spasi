"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { UtensilsCrossed, ShoppingBag, Wrench, Compass, ChevronLeft, ChevronRight } from "lucide-react";
import { WordFadeIn } from "@/components/magicui/WordFadeIn";
import { BlurFade } from "@/components/magicui/BlurFade";

interface SectorSlide {
  id: string;
  slug: string;
  name: string;
  category: string;
  icon: typeof UtensilsCrossed;
  latLng: string;
  imageSrc: string;
  imageAlt: string;
}

const SECTOR_SLIDES: SectorSlide[] = [
  {
    id: "fnb",
    slug: "kuliner-fnb",
    name: "Kuliner (F&B)",
    category: "Kafe, Restoran & Rumah Makan",
    icon: UtensilsCrossed,
    latLng: "LAT: -6.6024 • LNG: 106.8077",
    imageSrc: "/images/landing/sector-fnb.webp",
    imageAlt:
      "Tampilan aplikasi SPASI untuk sektor Kuliner (F&B) dengan skor kelayakan 84,5% Sangat Layak dan pemetaan 4 kuadran kompetitor.",
  },
  {
    id: "retail",
    slug: "ritel-belanja",
    name: "Ritel & Belanja",
    category: "Minimarket, Kelontong & Supermarket",
    icon: ShoppingBag,
    latLng: "LAT: -6.6152 • LNG: 106.8021",
    imageSrc: "/images/landing/sector-retail.webp",
    imageAlt:
      "Tampilan aplikasi SPASI untuk sektor Ritel & Belanja dengan skor kelayakan 63,2% Layak dan sebaran kompetitor minimarket.",
  },
  {
    id: "services",
    slug: "jasa-layanan",
    name: "Jasa & Layanan",
    category: "Laundry, Barbershop & Perbaikan",
    icon: Wrench,
    latLng: "LAT: -6.5792 • LNG: 106.8113",
    imageSrc: "/images/landing/sector-services.webp",
    imageAlt:
      "Tampilan aplikasi SPASI untuk sektor Jasa & Layanan dengan skor kelayakan 41,8% Kurang Layak dan pemetaan fasilitas sekitar.",
  },
];

export function SectorShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const io = new IntersectionObserver(([entry]) => {
      setIsVisible(entry.isIntersecting);
    });
    io.observe(section);

    const handleVisibility = () => {
      if (document.hidden) {
        setIsVisible(false);
      } else if (section) {
        const rect = section.getBoundingClientRect();
        setIsVisible(rect.top < window.innerHeight && rect.bottom > 0);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  useEffect(() => {
    if (isPaused || !isVisible) return;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % SECTOR_SLIDES.length);
    }, 4000);

    return () => clearInterval(timer);
  }, [isPaused, isVisible]);

  const activeSector = SECTOR_SLIDES[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + SECTOR_SLIDES.length) % SECTOR_SLIDES.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % SECTOR_SLIDES.length);
  };

  return (
    <section ref={sectionRef} id="sektor-usaha" className="bg-white py-24 sm:py-32 lg:py-40 render-deferred">
      <div className="mx-auto w-full max-w-[1800px] px-6 sm:px-12 lg:px-20">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="font-display text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-tight">
            <WordFadeIn words="Optimasi Spesifik Per Sektor" />
          </h2>
          <BlurFade delay={0.15}>
            <p className="mt-5 font-sans text-base text-slate-600 sm:text-lg leading-relaxed">
              Algoritma penilaian menyesuaikan bobot parameter spasial berdasarkan karakteristik nyata
              tiap industri bisnis.
            </p>
          </BlurFade>
        </div>

        <BlurFade delay={0.2} className="mt-12 flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {SECTOR_SLIDES.map((sector, index) => {
            const Icon = sector.icon;
            const isActive = index === activeIndex;
            return (
              <button
                key={sector.id}
                onClick={() => setActiveIndex(index)}
                className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  isActive
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80"
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? "text-accent-light" : "text-slate-500"}`} />
                <span>{sector.name}</span>
              </button>
            );
          })}
        </BlurFade>

        <BlurFade
          delay={0.25}
          className="mx-auto mt-10 sm:mt-12 w-full max-w-6xl xl:max-w-7xl"
        >
          <div
            className="w-full"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="relative w-full overflow-hidden rounded-2xl bg-white border border-slate-200/80 aspect-[4/3] sm:aspect-[16/9] flex flex-col">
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
                      spasi.app/home?sector={activeSector.slug}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <span className="hidden sm:inline-block rounded-full bg-white px-3 py-1 font-mono text-[11px] text-slate-600 tabular-nums border border-slate-200">
                    {activeSector.latLng}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1 text-[11px] font-semibold text-accent">
                    <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                    {activeSector.name}
                  </span>
                </div>
              </div>

              <div className="relative flex-1 min-h-0 bg-slate-100">
                {SECTOR_SLIDES.map((sector, index) => {
                  const isActive = index === activeIndex;
                  return (
                    <div
                      key={sector.id}
                      aria-hidden={!isActive}
                      className={`absolute inset-0 transition-opacity duration-500 ease-in-out select-none ${
                        isActive ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                      }`}
                    >
                      <Image
                        src={sector.imageSrc}
                        alt={sector.imageAlt}
                        fill
                        loading={index === 0 ? "eager" : "lazy"}
                        sizes="(max-width: 1280px) 100vw, 1280px"
                        className="object-cover object-left-top"
                      />
                    </div>
                  );
                })}

                <button
                  onClick={handlePrev}
                  aria-label="Sektor sebelumnya"
                  className="absolute left-4 top-1/2 z-10 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 ring-1 ring-slate-950/10 text-slate-700 hover:bg-white hover:text-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={handleNext}
                  aria-label="Sektor selanjutnya"
                  className="absolute right-4 top-1/2 z-10 -translate-y-1/2 flex h-10 w-10 items-center justify-center rounded-full bg-white/95 ring-1 ring-slate-950/10 text-slate-700 hover:bg-white hover:text-accent transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>

                <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 rounded-full bg-white/90 px-3 py-1.5 ring-1 ring-slate-950/10 backdrop-blur-sm">
                  {SECTOR_SLIDES.map((sector, index) => (
                    <button
                      key={sector.id}
                      onClick={() => setActiveIndex(index)}
                      aria-label={`Pindah ke slide ${sector.name}`}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        index === activeIndex ? "w-8 bg-accent" : "w-2 bg-slate-300 hover:bg-slate-400"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </BlurFade>
      </div>
    </section>
  );
}
