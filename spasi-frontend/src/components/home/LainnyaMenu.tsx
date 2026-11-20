"use client";

import * as React from "react";
import { Info, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { ServerStatusIndicator } from "./ServerStatusIndicator";

export interface LainnyaMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  isPanelOpen?: boolean;
}

export function LainnyaMenu({
  isOpen,
  onClose,
  onOpenSettings,
  onOpenAbout,
  isPanelOpen = false,
}: LainnyaMenuProps) {
  const menuRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-dock-lainnya-trigger]")) {
        return;
      }
      if (menuRef.current && !menuRef.current.contains(target as Node)) {
        onClose();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label="Menu Opsi Lainnya"
      className={cn(
        "fixed z-50 w-72 sm:w-80 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-300/90 ring-1 ring-slate-900/10 shadow-hud p-3 flex flex-col gap-2 origin-top-right transition-[transform,opacity,top] duration-150 animate-in fade-in zoom-in-95 left-[calc(1rem+440px-18rem)] sm:left-[calc(1rem+480px-20rem)]",
        isPanelOpen ? "top-[64px]" : "top-[88px] sm:top-[96px]"
      )}
    >
      <div className="flex flex-col gap-1">
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onOpenSettings();
          }}
          className="flex min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-slate-800 hover:text-accent hover:bg-accent-soft/70 active:scale-[0.97] transition-[color,background-color,transform] duration-150 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Settings className="h-4 w-4 text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Pengaturan</span>
        </button>

        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onOpenAbout();
          }}
          className="flex min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-semibold text-slate-800 hover:text-accent hover:bg-accent-soft/70 active:scale-[0.97] transition-[color,background-color,transform] duration-150 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <Info className="h-4 w-4 text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Tentang SPASI</span>
        </button>
      </div>

      <div className="h-px bg-slate-200 w-full" aria-hidden="true" />

      <div className="pt-0.5">
        <ServerStatusIndicator />
      </div>
    </div>
  );
}
