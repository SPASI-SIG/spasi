"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import React, { useRef } from "react";
import { ElectricTideGradient } from "@/components/auth/ElectricTideGradient";
import { useCircularTransition } from "@/components/providers/CircularTransitionProvider";

export function AuthLayoutShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { navigateWithCircle } = useCircularTransition();
  const logoRef = useRef<HTMLAnchorElement>(null);

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const rect = logoRef.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : 110;
    const y = rect ? rect.top + rect.height / 2 : 45;
    navigateWithCircle("/", { x, y }, { direction: "reverse", targetSelector: "#navbar-logo" });
  };

  return (
    <main className="min-h-screen w-full flex flex-col lg:flex-row bg-slate-50">
      <motion.section
        initial={{ opacity: 0, x: -18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{
          duration: 0.42,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="w-full lg:w-[40%] min-h-screen bg-white flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-14 border-r border-slate-200/80"
      >
        <header className="flex items-center">
          <Link
            ref={logoRef}
            href="/"
            onClick={handleLogoClick}
            className="inline-flex items-center transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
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
        </header>

        <div className="w-full max-w-md mx-auto my-auto py-8">
          {children}
        </div>

        <footer className="pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between text-xs text-slate-400 gap-2">
          <span>&copy; {new Date().getFullYear()} SPASI</span>
          <span className="font-mono text-[11px]">Platform Analisis Geospasial</span>
        </footer>
      </motion.section>

      <motion.aside
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: 0.65,
          ease: [0.16, 1, 0.3, 1],
        }}
        className="hidden lg:flex lg:w-[60%] min-h-screen relative overflow-hidden bg-[#22265E]"
        aria-hidden="true"
      >
        <ElectricTideGradient />
      </motion.aside>
    </main>
  );
}
