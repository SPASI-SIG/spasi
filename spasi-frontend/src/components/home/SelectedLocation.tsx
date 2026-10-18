"use client";

import Link from "next/link";
import { ArrowRight, ExternalLink, MapPin } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { Chip } from "@/components/ui/chip";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/ui/section";

export interface SelectedLocationProps {
  item: RecentAnalysis | null;
}

const SECTOR_LABELS: Record<BusinessType, string> = {
  fnb: "Kuliner (FnB)",
  retail: "Ritel",
  services: "Jasa",
};

export function SelectedLocation({ item }: SelectedLocationProps) {
  if (!item) {
    return (
      <Section aria-label="Detail lokasi terpilih" className="items-center justify-center py-8 text-text-secondary">
        <MapPin className="h-6 w-6 stroke-[1.5] text-text-tertiary" />
        <p className="text-label font-medium">Pilih lokasi untuk melihat detail.</p>
      </Section>
    );
  }

  const [lat, lng] = item.coordinates;
  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
  const sectorLabel = SECTOR_LABELS[item.business_type] ?? item.business_type;

  return (
    <Section aria-label={`Detail lokasi: ${item.title}`} className="gap-3">
      {/* Title 20/600 (wraps, no truncate) */}
      <div className="flex flex-col gap-1.5">
        <h2 className="text-value font-semibold text-text-primary break-words leading-snug">
          {item.title}
        </h2>
        {/* Category chip placed under title */}
        <div>
          <Chip variant="category">
            {sectorLabel}
          </Chip>
        </div>
      </div>

      {/* Address 15px with MapPin */}
      <div className="flex items-start gap-1.5 text-label text-text-secondary">
        <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-text-tertiary" aria-hidden="true" />
        <span className="break-words leading-relaxed">{item.address}</span>
      </div>

      {/* Street View Link */}
      <div>
        <a
          href={streetViewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-caption font-medium text-accent hover:text-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-inner"
        >
          <span>Buka Google Street View</span>
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {/* Full-width Outlined Action Button */}
      <Button
        as={Link}
        href={`/workspace/analysis?analysis_id=${encodeURIComponent(item.analysis_id)}`}
        variant="outline"
        className="w-full justify-center min-h-[40px]"
      >
        <span>Buka di Ruang Analisis</span>
        <ArrowRight className="h-4 w-4 ml-1.5" aria-hidden="true" />
      </Button>
    </Section>
  );
}
