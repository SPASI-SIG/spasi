"use client";

import React, { useEffect, useRef } from "react";

interface DitheredSpatialCanvasProps {
  className?: string;
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const HOTSPOTS = [
  { x: 0.5, y: 0.5, weight: 1.4, radius: 140 },
  { x: 0.38, y: 0.34, weight: 0.9, radius: 80 },
  { x: 0.58, y: 0.62, weight: 0.85, radius: 90 },
  { x: 0.44, y: 0.66, weight: 0.7, radius: 70 },
  { x: 0.64, y: 0.4, weight: 0.75, radius: 75 },
];

export function DitheredSpatialCanvas({ className = "" }: DitheredSpatialCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    let time = 0;
    let isVisible = true;

    const step = 8;
    const dotSize = 2;
    let cols = 0;
    let rows = 0;
    let staticIntensityMap = new Float32Array(0);
    let centerDistMap = new Float32Array(0);

    const recomputeStaticField = () => {
      cols = Math.ceil(width / step);
      rows = Math.ceil(height / step);
      const totalPoints = cols * rows;
      staticIntensityMap = new Float32Array(totalPoints);
      centerDistMap = new Float32Array(totalPoints);

      const centerX = width * 0.5;
      const centerY = height * 0.5;

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const px = c * step;
          const py = r * step;

          let intensity = 0;
          for (let i = 0; i < HOTSPOTS.length; i++) {
            const h = HOTSPOTS[i];
            const hx = h.x * width;
            const hy = h.y * height;
            const dx = px - hx;
            const dy = py - hy;
            const distSq = dx * dx + dy * dy;
            const sigmaSq = h.radius * h.radius;
            intensity += h.weight * Math.exp(-distSq / (2 * sigmaSq));
          }
          staticIntensityMap[idx] = intensity;

          const cdx = px - centerX;
          const cdy = py - centerY;
          centerDistMap[idx] = Math.sqrt(cdx * cdx + cdy * cdy);
        }
      }
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      recomputeStaticField();
      drawFrame();
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      const maxRadarRadius = Math.max(width, height) * 0.65;
      const radarRadius = (time * 40) % maxRadarRadius;

      for (let r = 0; r < rows; r++) {
        const bayerRow = BAYER_4X4[r % 4];
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const baseIntensity = staticIntensityMap[idx];
          const centerDist = centerDistMap[idx];

          let intensity = baseIntensity;
          const distToRadar = Math.abs(centerDist - radarRadius);
          if (distToRadar < 28) {
            intensity += (1 - distToRadar / 28) * 0.45;
          }

          const bayerValue = bayerRow[c % 4];
          if (intensity > (bayerValue / 16) * 0.75) {
            const px = c * step;
            const py = r * step;

            if (centerDist < 145) {
              const alpha = Math.min(0.85, 0.25 + intensity * 0.4);
              ctx.globalAlpha = alpha;
              ctx.fillStyle = "#2563EB";
              ctx.fillRect(px, py, dotSize, dotSize);
            } else if (intensity > 0.3) {
              const alpha = Math.min(0.45, 0.12 + intensity * 0.25);
              ctx.globalAlpha = alpha;
              ctx.fillStyle = "#94A3B8";
              ctx.fillRect(px, py, dotSize, dotSize);
            }
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const renderLoop = () => {
      if (!isVisible || prefersReducedMotion) return;
      time += 0.02;
      drawFrame();
      animId = requestAnimationFrame(renderLoop);
    };

    resize();

    const ro = new ResizeObserver(() => resize());
    if (canvas.parentElement) {
      ro.observe(canvas.parentElement);
    }

    const io = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting;
      if (!isVisible && animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      } else if (isVisible && !animId && !prefersReducedMotion) {
        animId = requestAnimationFrame(renderLoop);
      }
    });
    io.observe(canvas);

    const handleVisibility = () => {
      if (document.hidden) {
        if (animId) {
          cancelAnimationFrame(animId);
          animId = 0;
        }
      } else if (isVisible && !animId && !prefersReducedMotion) {
        animId = requestAnimationFrame(renderLoop);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    if (!prefersReducedMotion) {
      animId = requestAnimationFrame(renderLoop);
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      aria-hidden="true"
    />
  );
}
