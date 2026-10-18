"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ExternalLink, MapPin, Store } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import type { RecentAnalysis } from "@/types/home";
import type { BusinessType } from "@/types/spatial";

interface LocationPreviewCardProps {
  selectedAnalysis: RecentAnalysis | null;
  subtitle?: string;
}

const SECTOR_LABELS: Record<BusinessType, string> = {
  fnb: "Kuliner (FnB)",
  retail: "Ritel",
  services: "Jasa",
};

export function LocationPreviewCard({
  selectedAnalysis,
}: LocationPreviewCardProps) {
  const [imgError, setImgError] = useState(false);

  // Reset image error state whenever selected analysis changes
  useEffect(() => {
    setImgError(false);
  }, [selectedAnalysis?.analysis_id]);

  if (!selectedAnalysis) {
    return (
      <Card
        as="article"
        aria-label="Pratinjau Lokasi"
        className="flex h-[210px] w-full items-center justify-center text-text-secondary"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <MapPin className="h-7 w-7 stroke-[1.5] text-text-tertiary" />
          <p className="text-sm font-medium">Pilih pin peta atau lokasi terkini untuk melihat pratinjau.</p>
        </div>
      </Card>
    );
  }

  const [lat, lng] = selectedAnalysis.coordinates;
  const streetViewUrl = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lng}`;
  const workspaceUrl = `/workspace/analysis?analysis_id=${encodeURIComponent(
    selectedAnalysis.analysis_id
  )}`;
  const sectorLabel = SECTOR_LABELS[selectedAnalysis.business_type] ?? selectedAnalysis.business_type;

  return (
    <Card
      as="article"
      aria-label={`Pratinjau Lokasi: ${selectedAnalysis.title}`}
      className="p-0 overflow-hidden flex flex-row h-[210px] shrink-0 border border-border bg-surface"
    >
      {/* ~30% Full-height Media Panel on left, cropped, no overlay text */}
      <div className="relative h-full w-[30%] min-w-[140px] max-w-[200px] shrink-0 overflow-hidden border-r border-border bg-canvas">
        {selectedAnalysis.image_url && !imgError ? (
          <Image
            src={selectedAnalysis.image_url}
            alt={selectedAnalysis.title}
            fill
            priority
            sizes="(max-width: 1024px) 30vw, 200px"
            className="h-full w-full object-cover"
            onError={() => setImgError(true)}
            unoptimized
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-slate-100 text-accent">
            <Store className="h-10 w-10 stroke-[1.5]" />
          </div>
        )}
      </div>

      {/* Right Content Area */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 min-w-0">
        <div>
          {/* Title + Category Chip */}
          <div className="flex items-center gap-2.5 min-w-0">
            <h2
              className="text-[20px] font-semibold tracking-tight text-text-primary truncate"
              title={selectedAnalysis.title}
            >
              {selectedAnalysis.title}
            </h2>
            <Chip variant="category" className="shrink-0">
              {sectorLabel}
            </Chip>
          </div>

          {/* Address with MapPin */}
          <p
            className="mt-2 flex items-center gap-1.5 text-[14px] text-text-secondary truncate"
            title={selectedAnalysis.address}
          >
            <MapPin className="h-4 w-4 shrink-0 text-text-tertiary" />
            <span className="truncate">{selectedAnalysis.address}</span>
          </p>
        </div>

        {/* Actions Row: Tertiary street view link, Secondary outlined button */}
        <div className="mt-auto flex items-center justify-between border-t border-border pt-3">
          <Button
            as="a"
            href={streetViewUrl}
            target="_blank"
            rel="noopener noreferrer"
            variant="tertiary"
            size="sm"
            className="px-2 -ml-2 text-sm font-medium"
            title="Buka Google Street View untuk koordinat ini"
          >
            <span>Buka Google Street View</span>
            <ExternalLink className="h-4 w-4 stroke-[2]" />
          </Button>

          <Button
            as={Link}
            href={workspaceUrl}
            variant="secondary"
            size="sm"
            className="text-sm font-semibold"
            title={`Buka ${selectedAnalysis.title} di Ruang Analisis`}
          >
            <span>Buka di Ruang Analisis</span>
            <ArrowRight className="h-4 w-4 text-text-secondary" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
