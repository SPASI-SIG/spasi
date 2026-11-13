/**
 * Geolocation & Map Zoom Helper Utilities
 */

export const BOGOR_CENTER: [number, number] = [-6.5971, 106.806];

/**
 * Menghitung tingkat zoom Leaflet yang pas agar lingkaran radius buffer
 * proporsional terhadap tinggi layar container peta.
 */
export function calculateBufferZoom(lat: number, radiusMeters: number, mapHeight: number): number {
  if (radiusMeters <= 0 || mapHeight <= 0) return 13;
  const metersPerPixelEquator = 156543.03392;
  const metersPerPixelLat = metersPerPixelEquator * Math.cos((lat * Math.PI) / 180);
  const targetRatio = 0.35;
  const targetVal = (targetRatio * mapHeight * metersPerPixelLat) / (2 * radiusMeters);
  const zoom = Math.log2(targetVal);
  return Math.min(16, Math.max(12, Math.round(zoom)));
}

/**
 * Validasi apakah koordinat berada dalam rentang wajar area Bogor & sekitarnya
 */
export function isNearBogor(lat: number, lng: number): boolean {
  return lat >= -7.2 && lat <= -6.2 && lng >= 106.5 && lng <= 107.2;
}

