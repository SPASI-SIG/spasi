import type { Metadata, Viewport } from "next";
import { Space_Grotesk } from "next/font/google";
import localFont from "next/font/local";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { CircularTransitionProvider } from "@/components/providers/CircularTransitionProvider";
import "@fontsource/iosevka/400.css";
import "@fontsource/iosevka/600.css";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
  themeColor: "#1A49C6",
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
      className={`scroll-smooth ${hostGrotesk.variable} ${spaceGrotesk.variable}`}
    >
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Host+Grotesk:ital,wght@0,300..800;1,300..800&family=Space+Grotesk:wght@400..700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-slate-50 font-sans text-slate-900 antialiased selection:bg-accent-soft selection:text-accent-hover">
        <CircularTransitionProvider>
          <SmoothScrollProvider>{children}</SmoothScrollProvider>
        </CircularTransitionProvider>
      </body>
    </html>
  );
}
