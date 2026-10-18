"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Compass, LayoutGrid, LogOut, Map as MapIcon, UserRound } from "lucide-react";
import { authService } from "@/services/auth.service";
import type { User } from "@/types/auth";
import { ServerStatusIndicator } from "./ServerStatusIndicator";

interface HubNavbarProps {
  user: User | null;
}

function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function HubNavbar({ user }: HubNavbarProps) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await authService.logout();
    } finally {
      router.push("/login");
    }
  };

  return (
    <aside
      aria-label="Sidebar Navigasi"
      className="fixed bottom-0 inset-x-0 z-30 flex h-16 w-full items-center justify-around px-4 bg-shell/95 backdrop-blur-md border-t border-white/10 xl:static xl:h-full xl:w-sidebar xl:flex-col xl:justify-between xl:border-0 xl:p-0 xl:py-4 xl:px-2 xl:bg-transparent text-nav-inactive"
    >
      {/* Top Anchor: Brand Logo & Navigation Stack */}
      <div className="flex items-center gap-4 xl:flex-col xl:gap-6">
        <Link
          id="navbar-logo"
          href="/home"
          className="hidden xl:flex h-12 w-12 shrink-0 items-center justify-center transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:scale-105 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-light focus-visible:ring-offset-2 focus-visible:ring-offset-shell"
          title="SPASI — Sistem Pendukung Analisis Spasial Investasi"
          aria-label="SPASI Beranda"
        >
          <div className="flex flex-col items-center justify-center select-none" aria-hidden="true">
            <span className="font-display text-2xl font-black tracking-tight text-white leading-none">S</span>
            <span className="text-[9px] font-bold tracking-widest text-white/70 uppercase">SPASI</span>
          </div>
        </Link>

        <nav aria-label="Navigasi utama" className="flex items-center gap-2 xl:flex-col">
          <Link
            href="/home"
            aria-current="page"
            className="relative flex min-h-[44px] h-14 w-14 flex-col items-center justify-center gap-1 rounded-xl bg-white/[0.08] text-white shadow-xs transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-light focus-visible:ring-offset-2 focus-visible:ring-offset-shell"
            title="Beranda"
          >
            {/* Clear Accent Indicator */}
            <span className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full bg-accent-light" aria-hidden="true" />
            <LayoutGrid className="h-6 w-6 text-white" />
            <span className="text-[13px] font-semibold leading-none text-white">Beranda</span>
          </Link>

          <Link
            href="/workspace/analysis"
            className="flex min-h-[44px] h-14 w-14 flex-col items-center justify-center gap-1 rounded-xl text-nav-inactive hover:text-white hover:bg-white/[0.08] transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-light focus-visible:ring-offset-2 focus-visible:ring-offset-shell"
            title="Ruang Analisis"
          >
            <Compass className="h-6 w-6" />
            <span className="text-[13px] font-medium leading-none text-nav-inactive">Analisis</span>
          </Link>
        </nav>
      </div>

      {/* Bottom Anchor: User Account Avatar with 1px Ring */}
      <div className="flex items-center justify-center">
        <DropdownMenu.Root modal={false}>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full bg-white/10 text-caption font-semibold text-white hover:bg-white/20 ring-1 ring-white/[0.24] transition-colors duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-light focus-visible:ring-offset-2 focus-visible:ring-offset-shell"
              aria-label="Menu akun pengguna"
              title={user ? `Akun: ${user.name}` : "Menu akun"}
            >
              {user ? (
                <span className="font-sans text-caption font-semibold tabular-nums">
                  {initialsOf(user.name)}
                </span>
              ) : (
                <UserRound className="h-5 w-5" />
              )}
            </button>
          </DropdownMenu.Trigger>

          <DropdownMenu.Portal>
            <DropdownMenu.Content
              side="right"
              align="end"
              sideOffset={14}
              collisionPadding={16}
              className="z-[60] min-w-[260px] max-w-[320px] origin-[var(--radix-dropdown-menu-content-transform-origin)] rounded-2xl border border-border bg-surface p-3 text-caption text-text-secondary shadow-floating"
            >
              {/* Profil Singkat */}
              <div className="mb-2 rounded-xl bg-accent-soft/50 p-3">
                <p className="font-semibold text-text-primary text-[15px] break-words">{user?.name ?? "Pengguna"}</p>
                <p className="mt-0.5 text-caption text-text-tertiary break-all font-normal">{user?.email ?? "—"}</p>
              </div>

              {/* Tautan Navigasi */}
              <DropdownMenu.Item asChild>
                <Link
                  href="/workspace/analysis"
                  className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium text-text-secondary outline-none hover:bg-accent-soft hover:text-text-primary focus:bg-accent-soft focus:text-text-primary transition-colors duration-150"
                >
                  <MapIcon className="h-4 w-4 text-text-tertiary" aria-hidden="true" />
                  <span>Buka Ruang Analisis</span>
                </Link>
              </DropdownMenu.Item>

              <div className="my-2 border-t border-border" />

              {/* Status Server Terintegrasi */}
              <div className="px-1 py-1">
                <ServerStatusIndicator />
              </div>

              <div className="my-2 border-t border-border" />

              {/* Keluar */}
              <DropdownMenu.Item
                disabled={loggingOut}
                onSelect={(event) => {
                  event.preventDefault();
                  void handleLogout();
                }}
                className="flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-medium text-status-danger-text outline-none hover:bg-status-danger-bg/60 focus:bg-status-danger-bg/60 disabled:cursor-not-allowed disabled:opacity-60 transition-colors duration-150"
              >
                <LogOut className="h-4 w-4 text-status-danger-text" aria-hidden="true" />
                <span>{loggingOut ? "Keluar..." : "Keluar dari Akun"}</span>
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
    </aside>
  );
}
