"use client";

import Link from "next/link";
import Image from "next/image";
import { KineticArrowButton } from "./KineticArrowButton";

export function Navbar() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 w-full pointer-events-none">
      <div className="mx-auto flex w-full max-w-[1800px] items-center justify-between px-6 py-4 sm:px-12 sm:py-6 lg:px-20">
        <Link
          id="navbar-logo"
          href="/"
          className="pointer-events-auto flex items-center rounded-2xl bg-white border border-slate-200/80 px-4 py-2 sm:px-5 sm:py-2.5 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <Image
            src="/images/spasi-logo.webp"
            alt="SPASI — Pintar Lokasi Raih Potensi"
            width={160}
            height={70}
            priority
            className="h-8 sm:h-9 w-auto object-contain mix-blend-multiply"
          />
        </Link>

        <div className="pointer-events-auto flex items-center">
          <KineticArrowButton href="/login" size="md">
            Masuk
          </KineticArrowButton>
        </div>
      </div>
    </header>
  );
}
