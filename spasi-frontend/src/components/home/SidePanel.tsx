"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Sparkles, X } from "lucide-react";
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
          className="fixed left-4 top-[68px] bottom-4 z-30 w-[440px] sm:w-[480px] max-w-[calc(100vw-32px)] flex flex-col rounded-3xl bg-white border border-slate-300/90 ring-1 ring-slate-900/10 shadow-hud overflow-hidden pointer-events-auto"
        >
          {PANEL_VARIANT[activePanel] === "clean" && (
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-5 bg-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-accent-soft border border-accent-border text-accent">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </span>
                <h2 className="font-display text-[16px] font-bold tracking-tight text-slate-900 truncate">
                  {PANEL_TITLES[activePanel]}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup panel"
                className="-mr-1 flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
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
