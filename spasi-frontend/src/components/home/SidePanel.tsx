"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X } from "lucide-react";
import type { MainPanelType } from "./FloatingDock";

export interface SidePanelProps {
  activePanel: MainPanelType | null;
  onClose: () => void;
  children: React.ReactNode;
}

const PANEL_TITLES: Record<MainPanelType, string> = {
  ringkasan: "Ringkasan Portofolio",
  analisis: "Ruang Analisis Spasial",
  ai: "Konsultan AI Geospasial",
  riwayat: "Riwayat Analisis",
};

const PANEL_VARIANT: Record<MainPanelType, "expressive" | "clean"> = {
  ringkasan: "expressive",
  riwayat: "expressive",
  analisis: "expressive",
  ai: "clean",
};

export function SidePanel({ activePanel, onClose, children }: SidePanelProps) {
  const isOpen = activePanel !== null;
  const shouldReduceMotion = useReducedMotion();

  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence mode="wait">
      {isOpen && activePanel && (
        <motion.aside
          key={activePanel}
          aria-label={PANEL_TITLES[activePanel]}
          initial={shouldReduceMotion ? { opacity: 0 } : { x: "-108%" }}
          animate={shouldReduceMotion ? { opacity: 1 } : { x: 0 }}
          exit={shouldReduceMotion ? { opacity: 0 } : { x: "-108%" }}
          transition={{
            duration: shouldReduceMotion ? 0.05 : 0.22,
            ease: [0.32, 0.72, 0, 1],
          }}
          className="fixed left-4 top-14 bottom-4 z-30 w-[440px] sm:w-[480px] max-w-[calc(100vw-32px)] flex flex-col rounded-3xl bg-white border border-slate-200/80 shadow-floating overflow-hidden pointer-events-auto"
        >
          {PANEL_VARIANT[activePanel] === "clean" && (
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-100 px-6 bg-white">
              <span className="text-[15px] font-semibold text-slate-900">
                {PANEL_TITLES[activePanel]}
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup panel"
                className="-mr-2 flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:text-slate-800 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>
          )}

          <div
            tabIndex={0}
            data-lenis-prevent
            className="relative flex-1 overflow-y-auto overscroll-contain scrollbar-none focus-visible:outline-none h-full"
          >
            {children}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
