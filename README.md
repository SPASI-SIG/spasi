# SPASI — Sistem Pendukung Analisis Spasial Investasi

Platform **Spatial Decision Support System (SDSS)** dan *location intelligence* untuk mengevaluasi kelayakan lokasi usaha fisik di **Kota Bogor** pada sektor **Kuliner (F&B)**, **Ritel**, dan **Jasa**.

- **Frontend (Production):** https://fe-production-981f6f75.up.railway.app
- **Backend API (Production):** https://be-production-80d01d82.up.railway.app/api/v1

---

## Fitur Utama

1. **Pemindaian 4 Kuadran Paralel (`NE`, `NW`, `SW`, `SE`)**
   - Menarik data bisnis aktual di sekitar titik target menggunakan **Google Places API (New)** secara paralel per kuadran (hingga 240 titik mentah) dengan deduplikasi `place_id`, geofence lingkaran berbasis Haversine, dan ekstraksi kata kunci spesifik usaha.
2. **Pembobotan SPK Multi-Kriteria Berbasis PostGIS**
   - Menghitung skor kelayakan lokasi secara objektif dengan mempertimbangkan:
     - **Ekosistem Pasar & Kompetitor:** kurva kepadatan *sweet-spot* (mencegah area mati maupun *red ocean* hiper-saturasi), validasi trafik ulasan logaritmik, serta keseimbangan 4 kuadran.
     - **Fasilitas Penunjang (*Demand Generators*):** perhitungan jarak sferis (`ST_DWithin` / `ST_Distance`) ke **50 titik jangkar nyata di Kota Bogor** yang mencakup **Pendidikan** (kampus & sekolah), **Pusat Perbelanjaan / Mall**, dan **Transportasi Umum** (stasiun KRL, terminal bus, & halte Biskita Trans Pakuan), dengan bobot adaptif per sektor.
3. **Peta Interaktif Leaflet**
   - Visualisasi radius buffer analisis, batas 4 kuadran, pin kompetitor berkode kuadran, marker fasilitas penunjang (Pendidikan, Mall, Transportasi), mode *pick-on-map*, serta *auto-framing* zoom sesuai radius catchment.
4. **Konsultan Bisnis AI Tervalidasi (Gemini)**
   - Konsultasi interaktif dengan prompt yang di-*grounding* pada Top 10 kompetitor terdekat, Top 10 kompetitor terkuat, distribusi kuadran, dan fasilitas penunjang terdekat untuk menyusun strategi diferensiasi dan mitigasi risiko tanpa halusinasi data.
5. **Portofolio & Riwayat Analisis**
   - Autentikasi berbasis **Laravel Sanctum** dan penyimpanan hasil scan lengkap ke PostgreSQL/PostGIS untuk dibuka kembali kapan saja di ruang analisis.

---

## Tech Stack & Arsitektur

Repositori ini menggunakan struktur monorepo dengan pemisahan frontend dan backend:

| Komponen | Teknologi |
| :--- | :--- |
| **Frontend** (`spasi-frontend/`) | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Leaflet, Framer Motion, Lenis |
| **Backend** (`spasi-backend/`) | Laravel 13 (PHP 8.3+), Laravel Sanctum, FrankenPHP (Production) |
| **Database** | PostgreSQL 16 + PostGIS 3.4 |
| **Eksternal API** | Google Places API (New), Google Gemini API (`gemini-3.5-flash-lite`), CARTO Basemaps |
| **Deployment** | Railway (`fe`, `be`, `PostGIS`) |

```text
spasinew/
├── spasi-backend/          # REST API Laravel 13 + PostGIS Spatial Engine
├── spasi-frontend/         # Aplikasi web Next.js 14 + Peta Leaflet
└── commit-convention.md    # Standar penulisan pesan commit (Conventional Commits)
```

---

## Setup Lokal (Development)

### Prasyarat
- **PHP >= 8.3** & **Composer**
- **Node.js >= 18** & **npm**
- **PostgreSQL** dengan ekstensi **PostGIS** aktif
- API Key **Google Places API (New)** dan **Google Gemini API**

### 1. Backend (`spasi-backend`)

```bash
cd spasi-backend
composer install
cp .env.example .env
php artisan key:generate
```

Sesuaikan konfigurasi database PostgreSQL/PostGIS dan API key di `spasi-backend/.env`:

```env
DB_CONNECTION=pgsql
DB_HOST=127.0.0.1
DB_PORT=5432
DB_DATABASE=spasi_local
DB_USERNAME=postgres
DB_PASSWORD=your_password

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
GOOGLE_PLACES_API_KEY=your_google_places_api_key
```

Jalankan migrasi, seeder titik infrastruktur Kota Bogor, dan server pengembangan:

```bash
php artisan migrate
php artisan db:seed --class=InfrastructureSeeder
php artisan serve
```

Backend berjalan di `http://localhost:8000`.

### 2. Frontend (`spasi-frontend`)

```bash
cd spasi-frontend
npm install
cp .env.example .env.local
```

Pastikan variabel di `spasi-frontend/.env.local` mengarah ke backend lokal:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_CARTO_API_KEY=your_carto_key
```

Jalankan development server:

```bash
npm run dev
```

Frontend berjalan di `http://localhost:3000`.

---

## Ringkasan API Endpoints (`/api/v1`)

| Kelompok | Method & Endpoint | Deskripsi | Akses |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /health` | Status kesehatan API | Publik |
| **Auth** | `POST /auth/register`, `POST /auth/login` | Registrasi & login token Sanctum | Publik |
| **Auth** | `POST /auth/forgot-password`, `POST /auth/reset-password` | Alur pemulihan kata sandi | Publik |
| **Auth** | `GET /auth/me`, `PATCH /auth/me`, `POST /auth/logout` | Profil pengguna aktif & logout | Sanctum |
| **Dashboard** | `GET /home/overview` | Ringkasan statistik & analisis terbaru | Publik / Sanctum |
| **Wilayah** | `GET /regions`, `GET /regions/{id}/geojson` | Daftar kecamatan Kota Bogor & GeoJSON | Publik |
| **Kriteria** | `GET /criteria` | Matriks bobot kriteria SPK | Publik |
| **POI** | `GET /pois` | Daftar POI tersimpan | Publik |
| **POI** | `POST /pois/sync` | Sinkronisasi POI dari OSM Overpass | Sanctum |
| **Analisis** | `POST /analysis/scan-quadrants` | Scan 4 kuadran, anchor PostGIS, & skor SPK | Publik |
| **Analisis** | `POST /analysis/calculate` | Kalkulasi kelayakan spasial berbasis PostGIS | Publik |
| **Analisis** | `GET /analysis/history`, `GET /analysis/history/{id}` | Daftar & detail riwayat analisis | Publik |
| **Analisis** | `POST /analysis/history` | Simpan riwayat analisis pengguna | Sanctum |
| **AI** | `POST /ai/insights` | Konsultasi strategi bisnis grounded (Gemini) | Publik |

---

## Konvensi Commit

Proyek ini mengikuti [Conventional Commits](./commit-convention.md) dengan *scope* `(fe)`, `(be)`, `(db)`, dan `(root)`.
