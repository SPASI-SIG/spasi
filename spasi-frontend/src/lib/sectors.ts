import { ShoppingBag, UtensilsCrossed, Wrench, type LucideIcon } from 'lucide-react';
import type { BusinessType } from '@/types/spatial';

export interface SectorMeta {
  id: BusinessType;
  name: string;
  category: string;
  /** Radius buffer awal yang disarankan saat membuka ruang analisis (meter). */
  defaultRadius: number;
  icon: LucideIcon;
}

/** Metadata tampilan sektor FR-10. Selaras dengan `SectorShowcase` landing page. */
export const SECTORS: Record<BusinessType, SectorMeta> = {
  fnb: {
    id: 'fnb',
    name: 'Kuliner (F&B)',
    category: 'Kafe, Restoran & Rumah Makan',
    defaultRadius: 1000,
    icon: UtensilsCrossed,
  },
  retail: {
    id: 'retail',
    name: 'Ritel & Belanja',
    category: 'Minimarket, Kelontong & Supermarket',
    defaultRadius: 750,
    icon: ShoppingBag,
  },
  services: {
    id: 'services',
    name: 'Jasa & Layanan',
    category: 'Laundry, Barbershop & Perbaikan',
    defaultRadius: 500,
    icon: Wrench,
  },
};

export const SECTOR_LIST: SectorMeta[] = [SECTORS.fnb, SECTORS.retail, SECTORS.services];

/** URL ruang analisis (Slice 1/2) dengan preset sektor & radius. */
export function analysisHref(sector?: SectorMeta): string {
  if (!sector) return '/workspace/analysis';
  return `/workspace/analysis?sector=${sector.id}&radius=${sector.defaultRadius}`;
}
