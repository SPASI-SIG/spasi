"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Info, LogIn, LogOut, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { ServerStatusIndicator } from "./ServerStatusIndicator";

export interface LainnyaMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  isPanelOpen?: boolean;
  isAuthenticated?: boolean;
  onAuthAction?: () => void;
}

export function LainnyaMenu({
  isOpen,
  onClose,
  onOpenSettings,
  onOpenAbout,
  isPanelOpen = false,
  isAuthenticated = false,
  onAuthAction,
}: LainnyaMenuProps) {
  const menuRef = React.useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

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

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          ref={menuRef}
          role="menu"
          aria-label="Menu Opsi Lainnya"
          initial={{
            opacity: 0,
            transform: reduceMotion ? "none" : "translateY(-6px) scale(0.96)",
          }}
          animate={{
            opacity: 1,
            transform: "translateY(0px) scale(1)",
          }}
          exit={{
            opacity: 0,
            transform: reduceMotion ? "none" : "translateY(-4px) scale(0.97)",
          }}
          transition={{
            duration: reduceMotion ? 0.12 : 0.17,
            ease: [0.23, 1, 0.32, 1],
          }}
          className={cn(
            "fixed z-50 w-72 sm:w-80 max-w-[calc(100vw-32px)] origin-top-right rounded-2xl bg-white/95 backdrop-blur-[2px] ring-1 ring-slate-950/10 shadow-hud py-[16px] px-[32px] flex flex-col gap-3 left-[calc(1rem+460px-18rem)] sm:left-[calc(1rem+528px-20rem)]",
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
              className="flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2.5 -mx-3 text-type-body font-semibold text-slate-800 hover:text-accent hover:bg-accent-soft/70 active:scale-[0.97] transition-[color,background-color,transform] duration-150 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
              className="flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2.5 -mx-3 text-type-body font-semibold text-slate-800 hover:text-accent hover:bg-accent-soft/70 active:scale-[0.97] transition-[color,background-color,transform] duration-150 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <Info className="h-4 w-4 text-accent shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span>Tentang SPASI</span>
            </button>

            {onAuthAction && (
              <>
                <div className="my-1 h-px bg-slate-100 -mx-3" role="separator" />
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onClose();
                    onAuthAction();
                  }}
                  className={cn(
                    "flex min-h-[42px] items-center gap-3 rounded-xl px-3 py-2.5 -mx-3 text-type-body font-semibold active:scale-[0.97] transition-[color,background-color,transform] duration-150 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    isAuthenticated
                      ? "text-rose-700 hover:bg-rose-50 hover:text-rose-800"
                      : "text-accent hover:bg-accent-soft/70 hover:text-accent-hover"
                  )}
                >
                  {isAuthenticated ? (
                    <>
                      <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>Keluar</span>
                    </>
                  ) : (
                    <>
                      <LogIn className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>Masuk ke Akun</span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>

          <ServerStatusIndicator />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
