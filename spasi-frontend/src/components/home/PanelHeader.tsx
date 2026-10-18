"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { analysisHref } from "@/lib/sectors";

import { cn } from "@/lib/utils";

export interface PanelHeaderProps {
  subtitle?: string;
  isScrolled?: boolean;
}

export function PanelHeader({ isScrolled = false }: PanelHeaderProps) {
  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-3 bg-surface px-6 border-b border-border transition-shadow duration-200",
        isScrolled ? "shadow-sm" : ""
      )}
    >
      <h1 className="text-card-title text-text-primary whitespace-nowrap">Portofolio</h1>

      <Button
        as={Link}
        href={analysisHref()}
        variant="accent"
        size="md"
        className="min-h-[40px] h-10 shrink-0 whitespace-nowrap text-white font-semibold"
        aria-label="Buat analisis baru di Ruang Analisis"
      >
        <Plus className="h-4 w-4 text-white" aria-hidden="true" />
        <span className="text-white">Analisis baru</span>
      </Button>
    </header>
  );
}
