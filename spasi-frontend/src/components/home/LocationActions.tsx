"use client";

import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import { Button } from "@/components/ui/button";

export interface LocationActionsProps {
  item: RecentAnalysis | null;
}

export function LocationActions({ item }: LocationActionsProps) {
  if (!item) return null;

  const [lat, lng] = item.coordinates;
  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;

  return (
    <div className="flex flex-col items-center gap-3 px-6 pb-6 border-b border-border">
      {/* Full-width Outlined Action Button */}
      <Button
        as={Link}
        href={`/workspace/analysis?analysis_id=${encodeURIComponent(item.analysis_id)}`}
        variant="outline"
        className="w-full justify-center min-h-[40px] text-body-medium"
      >
        <span>Buka di Ruang Analisis</span>
        <ArrowRight className="h-4 w-4 ml-1.5" aria-hidden="true" />
      </Button>

      {/* 14px Street View Link with External Icon */}
      <a
        href={streetViewUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-[40px] items-center justify-center gap-1.5 text-body font-medium text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-inner transition-colors"
      >
        <span>Buka Google Street View</span>
        <ExternalLink className="h-4 w-4" aria-hidden="true" />
      </a>
    </div>
  );
}
