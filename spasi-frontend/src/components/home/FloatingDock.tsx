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
        "fixed left-4 z-40 flex items-center justify-between w-[440px] sm:w-[480px] max-w-[calc(100vw-32px)] bg-white/90 backdrop-blur-md border border-slate-200/80 px-3 py-2 sm:px-4 sm:py-2.5 transition-[top,border-radius,box-shadow] duration-200 ease-out select-none",
        isPanelOpen
          ? "top-0 rounded-b-2xl rounded-t-none border-t-0 shadow-sm"
          : "top-4 rounded-2xl shadow-floating"
      )}
    >
      <div className="flex items-center pr-2.5 sm:pr-3.5 border-r border-slate-200/70 shrink-0">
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
                "group flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 transition-[color,background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600",
                isSelected
                  ? "text-[#0F172A] font-semibold bg-slate-100/60"
                  : "text-[#2563EB] hover:text-blue-700 hover:bg-blue-50/50"
              )}
            >
              {!isPanelOpen && (
                <Icon
                  className="h-5 w-5 text-[#2563EB] shrink-0"
                  strokeWidth={1.25}
                  aria-hidden="true"
                />
              )}
              <span className="text-[13px] sm:text-[14px] font-medium leading-none">{label}</span>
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
            "group flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 text-[#2563EB] hover:text-blue-700 hover:bg-blue-50/50 transition-[color,background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600",
            isLainnyaOpen && "bg-blue-50/70"
          )}
        >
          {!isPanelOpen && (
            <MoreHorizontal
              className="h-5 w-5 text-[#2563EB] shrink-0"
              strokeWidth={1.25}
              aria-hidden="true"
            />
          )}
          <span className="text-[13px] sm:text-[14px] font-medium leading-none">Lainnya</span>
        </button>
      </div>
    </nav>
  );
}
