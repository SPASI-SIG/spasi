"use client";

import { MapPin } from "lucide-react";
import type { RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";
import { Chip } from "@/components/ui/chip";
import { Section } from "@/components/ui/section";

export interface SelectedLocationProps {
  item: RecentAnalysis | null;
}

const SECTOR_LABELS: Record<BusinessType, string> = {
  fnb: "Kuliner",
  retail: "Ritel",
  services: "Jasa",
};

export function SelectedLocation({ item }: SelectedLocationProps) {
  if (!item) {
    return (
      <Section aria-label="Detail lokasi terpilih" className="items-center justify-center py-6 text-text-secondary">
        <MapPin className="h-6 w-6 stroke-[1.5] text-text-tertiary" />
        <p className="text-label font-medium">Pilih lokasi untuk melihat detail.</p>
      </Section>
    );
  }

  const sectorLabel = SECTOR_LABELS[item.business_type] ?? item.business_type;

  return (
    <Section aria-label={`Detail lokasi: ${item.title}`} className="gap-2 py-4">
      {/* Title exactly 22/600 with Category Chip beside/under */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-panel-title font-semibold text-text-primary break-words leading-tight">
            {item.title}
          </h2>
          <div className="shrink-0 mt-0.5">
            <Chip variant="category">
              {sectorLabel}
            </Chip>
          </div>
        </div>
      </div>

      {/* Address 14-15px with MapPin */}
      <div className="flex items-start gap-1.5 text-label text-text-secondary">
        <MapPin className="h-4 w-4 shrink-0 mt-0.5 text-text-tertiary" aria-hidden="true" />
        <span className="break-words leading-relaxed">{item.address}</span>
      </div>
    </Section>
  );
}
