import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import "./globals.css";

const clashDisplay = localFont({
  src: "../fonts/ClashDisplay-Variable.ttf",
  variable: "--font-display",
  display: "swap",
  preload: true,
});

const archivo = localFont({
  src: "../fonts/Archivo-Variable.ttf",
  variable: "--font-body",
  display: "swap",
  preload: true,
});

export const metadata: Metadata = {
  title: "SPASI — Sistem Pendukung Analisis Spasial Investasi",
  description:
    "Sistem Pendukung Analisis Spasial Investasi berbasis WebGIS dan AI Virtual Consultant. Validasi kelayakan lokasi fisik usaha (F&B, ritel, jasa) dengan kalkulasi radius real-time dan asisten cerdas spasial.",
  keywords: [
    "SPASI",
    "WebGIS",
    "Spatial Decision Support System",
    "SDSS",
    "Analisis Spasial",
    "Kelayakan Lokasi Bisnis",
    "AI Consultant",
  ],
  authors: [{ name: "SPASI Team" }],
  icons: {
    icon: [
      { url: "/favicon.webp", type: "image/webp" },
    ],
    shortcut: "/favicon.webp",
    apple: "/favicon.webp",
  },
};

export const viewport: Viewport = {
  themeColor: "#2563EB",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`scroll-smooth ${archivo.variable} ${clashDisplay.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `if('scrollRestoration' in history){history.scrollRestoration='manual';}window.addEventListener('load',function(){window.scrollTo(0,0);});`,
          }}
        />
      </head>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900">
        <SmoothScrollProvider>{children}</SmoothScrollProvider>
      </body>
    </html>
  );
}
