import type { Metadata } from "next";
import { HomeHub } from "@/components/home/HomeHub";

export const metadata: Metadata = {
  title: "Beranda — SPASI",
  description: "Pusat kendali analisis lokasi bisnis Anda di SPASI.",
};

export default function HomePage() {
  return <HomeHub />;
}
