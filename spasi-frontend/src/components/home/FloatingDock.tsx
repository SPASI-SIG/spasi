"use client";

import * as React from "react";
import Image from "next/image";
import { Clock, Compass, LayoutGrid, MoreHorizontal, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export type MainPanelType = "ringkasan" | "analisis" | "ai" | "riwayat";

export interface FloatingDockProps {
  activePanel: MainPanelType | null;
  onSelectPanel: (panel: MainPanelType) => void;
  onToggleLainnya: () => void;
  isLainnyaOpen: boolean;
}

interface DockItem {
  key: MainPanelType;
  label: string;
  icon: React.ElementType;
}

const MAIN_ITEMS: DockItem[] = [
  { key: "ringkasan", label: "Ringkasan", icon: LayoutGrid },
  { key: "analisis", label: "Analisis", icon: Compass },
  { key: "ai", label: "AI", icon: Sparkles },
  { key: "riwayat", label: "Riwayat", icon: Clock },
];

export function FloatingDock({
  activePanel,
  onSelectPanel,
  onToggleLainnya,
  isLainnyaOpen,
}: FloatingDockProps) {
  const isPanelOpen = activePanel !== null;

  return (
    <nav
      aria-label="Navigasi Spasial HUD"
      className={cn(
        "fixed left-4 z-40 flex items-center justify-between w-[440px] sm:w-[480px] max-w-[calc(100vw-32px)] bg-white/95 backdrop-blur-md border border-slate-300/90 ring-1 ring-slate-900/10 px-3 sm:px-4 transition-[top,border-radius,box-shadow] duration-200 ease-out select-none",
        isPanelOpen
          ? "top-0 h-[56px] rounded-b-2xl rounded-t-none border-t-0 shadow-sm"
          : "top-4 py-2 sm:py-2.5 rounded-2xl shadow-hud"
      )}
    >
      <div className="flex items-center pr-2.5 sm:pr-3.5 border-r border-slate-300/80 shrink-0">
        <Image
          src="/images/spasi-logo.webp"
          alt="SPASI Logo"
          width={160}
          height={70}
          className="h-7 sm:h-8 w-auto object-contain mix-blend-multiply"
          priority
        />
      </div>

      <div className="flex items-center justify-around flex-1 gap-1 sm:gap-1.5 ml-1 sm:ml-1.5">
        {MAIN_ITEMS.map(({ key, label, icon: Icon }) => {
          const isSelected = activePanel === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectPanel(key)}
              aria-current={isSelected ? "page" : undefined}
              className={cn(
                "group flex min-h-[40px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 sm:px-2.5 transition-[color,background-color,box-shadow,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1",
                isSelected
                  ? "bg-accent-soft text-accent font-semibold ring-1 ring-inset ring-accent-border"
                  : "text-slate-700 hover:text-accent hover:bg-accent-soft/80"
              )}
            >
              {!isPanelOpen && (
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0 transition-colors duration-150",
                    isSelected ? "text-accent" : "text-slate-700 group-hover:text-accent"
                  )}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              )}
              <span className="text-[12.5px] sm:text-[13px] font-semibold leading-none">{label}</span>
            </button>
          );
        })}

        <button
          type="button"
          data-dock-lainnya-trigger="true"
          onClick={onToggleLainnya}
          aria-expanded={isLainnyaOpen}
          aria-haspopup="menu"
          className={cn(
            "group flex min-h-[40px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 sm:px-2.5 transition-[color,background-color,box-shadow,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-1",
            isLainnyaOpen
              ? "bg-accent-soft text-accent font-semibold ring-1 ring-inset ring-accent-border"
              : "text-slate-700 hover:text-accent hover:bg-accent-soft/80"
          )}
        >
          {!isPanelOpen && (
            <MoreHorizontal
              className={cn(
                "h-[18px] w-[18px] shrink-0 transition-colors duration-150",
                isLainnyaOpen ? "text-accent" : "text-slate-700 group-hover:text-accent"
              )}
              strokeWidth={1.75}
              aria-hidden="true"
            />
          )}
          <span className="text-[12.5px] sm:text-[13px] font-semibold leading-none">Lainnya</span>
        </button>
      </div>
    </nav>
  );
}
