"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { analysisHref } from "@/lib/sectors";
import { cn } from "@/lib/utils";

export interface PanelHeaderProps {
  totalCount?: number;
  subtitle?: string;
  isScrolled?: boolean;
}

export function PanelHeader({ isScrolled = false }: PanelHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-[72px] shrink-0 items-center justify-between bg-surface px-6 wide:px-7 border-b border-border transition-shadow duration-150",
        isScrolled ? "shadow-sm" : ""
      )}
    >
      <h1 className="text-[18px] font-semibold text-text-primary leading-none">
        Portofolio
      </h1>

      <Link
        href={analysisHref()}
        className="inline-flex h-10 items-center gap-1.5 rounded-[12px] bg-accent px-4 text-[14px] font-medium text-white hover:bg-accent-hover active:scale-[0.97] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        aria-label="Analisis baru"
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>Analisis baru</span>
      </Link>
    </header>
  );
}
