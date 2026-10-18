import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { CircularTransitionProvider } from "@/components/providers/CircularTransitionProvider";
import "@fontsource/iosevka/400.css";
import "@fontsource/iosevka/600.css";
import "./globals.css";

const venera = localFont({
  src: [
    {
      path: "../fonts/Venera-500.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../fonts/Venera-700.otf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../fonts/Venera-900.otf",
      weight: "900",
      style: "normal",
    },
  ],
  variable: "--font-display",
  display: "swap",
  preload: true,
});

const hostGrotesk = localFont({
  src: [
    {
      path: "../fonts/HostGrotesk-VariableFont_wght.ttf",
      style: "normal",
    },
    {
      path: "../fonts/HostGrotesk-Italic-VariableFont_wght.ttf",
      style: "italic",
    },
  ],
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
      className={`scroll-smooth ${hostGrotesk.variable} ${venera.variable}`}
    >
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-blue-100 selection:text-blue-900">
        <CircularTransitionProvider>
          <SmoothScrollProvider>{children}</SmoothScrollProvider>
        </CircularTransitionProvider>
      </body>
    </html>
  );
}
