/** Sektor usaha target (FR-10). Nilai mengikuti kontrak `business_type` backend. */
export type BusinessType = 'fnb' | 'retail' | 'services';

/** Klasifikasi kelayakan hasil scoring backend (FR-23). Frontend hanya menampilkan, tidak menghitung. */
export type FeasibilityClassification = 'Sangat Layak' | 'Layak' | 'Kurang Layak';

/** Koordinat WGS84 dalam urutan [latitude, longitude]. */
export type LatLngTuple = [number, number];
