"use client";

import { useEffect, useRef } from "react";

interface CurvedTextRibbonProps {
  className?: string;
}

export function CurvedTextRibbon({ className = "" }: CurvedTextRibbonProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const textPathRef = useRef<SVGTextPathElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    let offset = 0;
    let animId = 0;
    let isVisible = true;
    let lastTimestamp = 0;
    let lastRender = 0;
    const FRAME_INTERVAL_MS = 40;

    const animate = (timestamp: number) => {
      if (!isVisible) {
        animId = 0;
        return;
      }

      if (lastRender && timestamp - lastRender < FRAME_INTERVAL_MS) {
        animId = requestAnimationFrame(animate);
        return;
      }

      const delta = lastTimestamp ? Math.min(0.1, (timestamp - lastTimestamp) / 1000) : 0.04;
      lastTimestamp = timestamp;
      lastRender = timestamp;

      offset -= delta * 30;
      if (offset <= -1800) {
        offset += 1800;
      }
      if (textPathRef.current) {
        textPathRef.current.setAttribute("startOffset", `${offset.toFixed(1)}px`);
      }
      animId = requestAnimationFrame(animate);
    };

    const io = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (!isVisible && animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      } else if (isVisible && !animId) {
        lastTimestamp = performance.now();
        lastRender = 0;
        animId = requestAnimationFrame(animate);
      }
    });
    io.observe(container);

    const handleVisibility = () => {
      if (document.hidden) {
        if (animId) {
          cancelAnimationFrame(animId);
          animId = 0;
        }
      } else if (isVisible && !animId) {
        lastTimestamp = performance.now();
        lastRender = 0;
        animId = requestAnimationFrame(animate);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    lastTimestamp = performance.now();
    animId = requestAnimationFrame(animate);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      io.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const phrase = (
    <>
      SPASI <tspan className="fill-accent font-bold">&bull;</tspan> SISTEM
      PENDUKUNG ANALISIS SPASIAL INVESTASI{" "}
      <tspan className="fill-accent font-bold">&bull;</tspan>{" "}
    </>
  );

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden py-4 select-none pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 1800 120"
        className="w-full h-24 sm:h-28 md:h-32 overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          id="spatial-ribbon-path"
          d="M -300 55 Q -150 18, 0 55 T 300 55 T 600 55 T 900 55 T 1200 55 T 1500 55 T 1800 55 T 2100 55 T 2400 55"
          fill="none"
        />
        <text className="font-display text-[11px] sm:text-[12px] md:text-[13px] font-bold uppercase tracking-[0.2em] fill-slate-400">
          <textPath
            ref={textPathRef}
            href="#spatial-ribbon-path"
            startOffset="0px"
          >
            {phrase}
            {phrase}
            {phrase}
            {phrase}
            {phrase}
            {phrase}
          </textPath>
        </text>
      </svg>
    </div>
  );
}
