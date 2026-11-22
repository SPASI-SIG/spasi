import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, Shield } from "lucide-react";

export const metadata: Metadata = {
  title: "Ketentuan Layanan (Terms of Service) — SPASI",
  description: "Syarat dan ketentuan penggunaan platform WebGIS Sistem Pendukung Analisis Spasial Investasi (SPASI).",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-accent-soft selection:text-accent-hover">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/home"
            className="flex items-center gap-2.5 text-slate-700 hover:text-slate-900 transition-colors"
          >
            <Image
              src="/images/spasi-logo.webp"
              alt="SPASI Logo"
              width={120}
              height={52}
              className="h-7 w-auto object-contain mix-blend-multiply"
            />
            <span className="font-display font-semibold text-type-body tracking-tight text-slate-900">SPASI</span>
          </Link>

          <Link
            href="/home"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-type-label font-semibold text-slate-700 hover:bg-slate-100 hover:text-accent active:scale-[0.97] transition-[background-color,color,transform] duration-150"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-12 shadow-sm space-y-10">
          <div className="space-y-3 border-b border-slate-200/80 pb-8">
            <div className="inline-flex items-center gap-2 text-type-label font-semibold text-accent">
              <Shield className="h-4 w-4" strokeWidth={1.75} />
              <span>Dokumen Legal & Regulasi</span>
            </div>
            <h1 className="font-display text-type-header font-bold tracking-tight text-slate-900">
              Ketentuan Layanan (Terms of Service)
            </h1>
            <p className="text-type-secondary text-slate-500">
              Terakhir diperbarui: 25 Oktober 2026 · Berlaku untuk seluruh pengguna platform SPASI
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="font-display text-type-body font-bold text-slate-900">1. Penerimaan Ketentuan</h2>
            <p className="text-type-body text-slate-600">
              Dengan mengakses atau menggunakan platform Sistem Pendukung Analisis Spasial Investasi (&quot;SPASI&quot;),
              Anda menyatakan bahwa Anda telah membaca, memahami, dan menyetujui untuk terikat oleh Ketentuan
              Layanan ini. Jika Anda tidak menyetujui ketentuan ini, Anda tidak diperkenankan mengakses atau
              menggunakan fitur analitik geospasial SPASI.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-type-body font-bold text-slate-900">2. Ruang Lingkup Layanan WebGIS</h2>
            <p className="text-type-body text-slate-600">
              SPASI menyediakan layanan Spatial Decision Support System (SDSS) untuk membantu evaluasi kelayakan
              lokasi bisnis komersial (F&B, ritel, dan jasa) melalui agregasi data spasial terbuka, kalkulasi
              skor multi-kriteria, dan asistensi virtual berbasis AI.
            </p>
            <p className="text-type-body text-slate-600">
              Sesuai dengan Piagam Proyek (Project Charter), SPASI secara tegas <strong>tidak menyediakan</strong> fitur
              jejaring sosial publik (komentar, feed sosial, like/follow), navigasi GPS turn-by-turn langsung,
              maupun chatbot umum tanpa konteks spasial aktif.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-type-body font-bold text-slate-900">3. Hak Kekayaan Intelektual & Lisensi Data</h2>
            <p className="text-type-body text-slate-600">
              Data peta dasar dan titik minat (POI) bersumber dari OpenStreetMap (OSM) di bawah lisensi Open
              Database License (ODbL) oleh OpenStreetMap Foundation, serta ubin basemap oleh CARTO. Hak cipta
              atas algoritma normalisasi skor, visualisasi antarmuka, dan arsitektur model AI berada pada pengembang
              resmi SPASI.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-type-body font-bold text-slate-900">4. Batasan Tanggung Jawab Keputusan Investasi</h2>
            <p className="text-type-body text-slate-600">
              Seluruh skor kelayakan (0–100%), klasifikasi potensi (Sangat Layak, Layak, Kurang Layak), dan output
              konsultasi AI disajikan semata-mata sebagai instrumen pendukung keputusan (decision support tool), bukan
              sebagai jaminan kepastian finansial atau kepastian hukum perizinan usaha. Pengguna bertanggung jawab
              penuh atas survei fisik lapangan dan mitigasi risiko komersial mandiri.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-type-body font-bold text-slate-900">5. Akun Pengguna & Keamanan Data</h2>
            <p className="text-type-body text-slate-600">
              Pengguna wajib menjaga kerahasiaan kredensial autentikasi (email dan kata sandi). SPASI menerapkan
              enkripsi HTTPS dan tokenisasi berbasis Laravel Sanctum untuk menjaga keamanan sesi pengguna dari
              akses tidak sah.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-type-body font-bold text-slate-900">6. Kontak & Bantuan</h2>
            <p className="text-type-body text-slate-600">
              Pertanyaan mengenai Ketentuan Layanan ini dapat diajukan kepada tim pengembang melalui portal resmi
              atau repositori proyek SPASI.
            </p>
          </section>
        </div>
      </main>

      <footer className="border-t border-slate-200/80 bg-white py-8 text-center text-type-label text-slate-500">
        <p>© 2026 SPASI (Sistem Pendukung Analisis Spasial Investasi). Hak Cipta Dilindungi Undang-Undang.</p>
      </footer>
    </div>
  );
}
