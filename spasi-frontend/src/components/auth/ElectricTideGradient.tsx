"use client";

import { ComponentType, CSSProperties } from "react";
import dynamic from "next/dynamic";

interface ElectricTideProps {
  className?: string;
  style?: CSSProperties;
  speed?: number;
  paused?: boolean;
}

const ElectricTide = dynamic(
  () => import("./ElectricTideCanvas") as Promise<{ default: ComponentType<ElectricTideProps> }>,
  { ssr: false }
);

export function ElectricTideGradient() {
  return (
    <div className="relative w-full h-full min-h-screen overflow-hidden bg-[#22265E]">
      <ElectricTide
        className="w-full h-full"
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          aspectRatio: "auto",
        }}
        speed={20}
      />
    </div>
  );
}
