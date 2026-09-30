# 📝 SPASI API Endpoint Checklist

Dokumen ini melacak status pengembangan dan pengujian *endpoint* API untuk proyek SPASI (Sistem Pendukung Analisis Spasial Investasi).

## 🟢 1. Autentikasi (Laravel Sanctum)
Status: **SELESAI**
- [x] `POST /api/v1/auth/register` - Registrasi pengguna baru.
- [x] `POST /api/v1/auth/login` - Autentikasi, multi-device token, handling error 401.
- [x] `POST /api/v1/auth/forgot-password` - Generate token reset & kirim email via Mailtrap.
- [x] `POST /api/v1/auth/reset-password` - Validasi token & update password baru di database.

## 🟢 2. Artificial Intelligence (Gemini API)
Status: **SELESAI**
- [x] `POST /api/v1/ai/insights` - Menerima data SPK dan mengembalikan narasi bisnis spasial menggunakan model `gemini-3.1-flash-lite`.

## 🟡 3. Wilayah & Region (PostGIS)
Status: **BELUM DIMULAI**
- [ ] `GET /api/v1/regions` - Mengambil daftar wilayah administrasi (nama, ID).
- [ ] `GET /api/v1/regions/{id}/geojson` - Mengembalikan koordinat poligon murni untuk rendering Leaflet/Mapbox di Next.js.

## 🟡 4. Manajemen POI & Outscraper
Status: **BELUM DIMULAI**
- [ ] `POST /api/v1/pois/scrape-outscraper` - (Admin) Memicu backend menembak API Outscraper dan menyimpan hasilnya ke PostgreSQL.
- [ ] `GET /api/v1/pois` - (User) Menarik data POI lokal berdasarkan kategori dan radius (menggunakan filter spasial spasial/PostGIS).

## 🟡 5. Kriteria & SPK (Sistem Pendukung Keputusan)
Status: **BELUM DIMULAI**
- [ ] `GET /api/v1/criteria` - Mengambil variabel dan bobot parameter analisis.
- [ ] `POST/PUT/DELETE /api/v1/criteria` - (Admin) Manajemen CRUD nilai kriteria secara dinamis.

## 🟡 6. Analisis Spasial Utama
Status: **BELUM DIMULAI**
- [ ] `POST /api/v1/analysis/calculate` - Kalkulasi skor kelayakan lokasi target berdasarkan ST_Distance PostGIS terhadap kriteria POI.
- [ ] `POST /api/v1/analysis/history` - Menyimpan hasil kalkulasi lokasi potensial ke database (bookmark pengguna).
- [ ] `GET /api/v1/analysis/history` - Menampilkan daftar riwayat lokasi yang pernah dianalisis oleh user yang login.