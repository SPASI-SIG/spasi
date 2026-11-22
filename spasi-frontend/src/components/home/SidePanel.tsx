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

const EXPRESSIVE_PANEL_BG =
  "linear-gradient(to bottom, #161B47 0%, #1C2560 72px, #283C8F 132px, #4560B8 168px, #FFFFFF 176px)";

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

  const isExpressive = activePanel ? PANEL_VARIANT[activePanel] === "expressive" : false;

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
          style={isExpressive ? { background: EXPRESSIVE_PANEL_BG } : undefined}
          className={`fixed left-4 top-[68px] bottom-4 z-30 w-[460px] sm:w-[528px] max-w-[calc(100vw-32px)] flex flex-col rounded-3xl ${
            isExpressive ? "" : "bg-white"
          } ring-1 ring-slate-950/15 shadow-hud overflow-hidden pointer-events-auto`}
        >
          {PANEL_VARIANT[activePanel] === "clean" && (
            <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-[32px] sm:px-[48px] bg-white">
              <div className="flex items-center gap-2.5 min-w-0">
                <Sparkles className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.75} aria-hidden="true" />
                <h2 className="font-display text-type-body font-bold text-slate-900 truncate">
                  {PANEL_TITLES[activePanel]}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup panel"
                className="-mr-1.5 flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 active:scale-[0.97] transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
            {children}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
