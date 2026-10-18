"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { analysisHref } from "@/lib/sectors";

export interface PanelHeaderProps {
  subtitle: string;
}

export function PanelHeader({ subtitle }: PanelHeaderProps) {
  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 bg-surface px-6 py-4 border-b border-border">
      <div className="flex flex-col min-w-0">
        <h1 className="text-card-title text-text-primary leading-tight">Portofolio</h1>
        <p className="mt-0.5 text-caption text-text-secondary leading-snug break-words">
          {subtitle}
        </p>
      </div>

      <Button as={Link} href={analysisHref()} variant="accent" size="sm" className="min-h-[40px] shrink-0" aria-label="Buat analisis baru di Ruang Analisis">
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>Analisis baru</span>
      </Button>
    </header>
  );
}
