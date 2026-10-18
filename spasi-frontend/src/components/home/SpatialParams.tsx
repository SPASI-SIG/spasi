"use client";

import type { RecentAnalysis } from "@/types/home";
import { Row } from "@/components/ui/row";
import { Section } from "@/components/ui/section";

export interface SpatialParamsProps {
  item: RecentAnalysis | null;
}

export function SpatialParams({ item }: SpatialParamsProps) {
  if (!item) return null;

  const areaKm2 = (Math.PI * Math.pow(item.radius_meters, 2)) / 1_000_000;

  return (
    <Section aria-label="Parameter Spasial" className="gap-3">
      <h2 className="text-section-heading text-text-primary">Parameter Spasial</h2>
      <div className="flex flex-col">
        <Row
          label="Radius Buffer"
          value={`${item.radius_meters.toLocaleString("id-ID")} m`}
        />
        <Row
          label="Luas Area"
          value={`${areaKm2.toFixed(2)} km²`}
        />
        <Row
          label="Koordinat"
          value={`${item.coordinates[0].toFixed(4)}, ${item.coordinates[1].toFixed(4)}`}
        />
      </div>
    </Section>
  );
}
