"use client";

import { useEffect, useRef } from "react";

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

const FRAME_INTERVAL_MS = 33;

export function DitheredSpatialCanvas({ className = "" }: DitheredSpatialCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const staticCanvas = document.createElement("canvas");
    const staticCtx = staticCanvas.getContext("2d", { alpha: true });
    if (!staticCtx) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let animId = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let time = 0;
    let isVisible = true;
    let lastTimestamp = 0;
    let lastRender = 0;

    const step = 8;
    const dotSize = 2;
    let cols = 0;
    let rows = 0;
    let staticIntensityMap = new Float32Array(0);
    let centerDistMap = new Float32Array(0);
    let bayerThresholdMap = new Float32Array(0);

    const recomputeStaticField = () => {
      cols = Math.ceil(width / step);
      rows = Math.ceil(height / step);
      const totalPoints = cols * rows;
      staticIntensityMap = new Float32Array(totalPoints);
      centerDistMap = new Float32Array(totalPoints);
      bayerThresholdMap = new Float32Array(totalPoints);

      const centerX = width * 0.5;
      const centerY = height * 0.5;

      staticCanvas.width = Math.max(1, Math.floor(width * dpr));
      staticCanvas.height = Math.max(1, Math.floor(height * dpr));
      staticCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      staticCtx.clearRect(0, 0, width, height);

      for (let r = 0; r < rows; r++) {
        const bayerRow = BAYER_4X4[r % 4];
        const py = r * step;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const px = c * step;

          let intensity = 0;
          for (let i = 0; i < HOTSPOTS.length; i++) {
            const h = HOTSPOTS[i];
            const dx = px - h.x * width;
            const dy = py - h.y * height;
            const sigmaSq = h.radius * h.radius;
            intensity += h.weight * Math.exp(-(dx * dx + dy * dy) / (2 * sigmaSq));
          }
          staticIntensityMap[idx] = intensity;

          const cdx = px - centerX;
          const cdy = py - centerY;
          const centerDist = Math.sqrt(cdx * cdx + cdy * cdy);
          centerDistMap[idx] = centerDist;

          const threshold = (bayerRow[c % 4] / 16) * 0.75;
          bayerThresholdMap[idx] = threshold;

          if (intensity > threshold) {
            if (centerDist < 145) {
              staticCtx.globalAlpha = Math.min(0.85, 0.25 + intensity * 0.4);
              staticCtx.fillStyle = "#1A49C6";
              staticCtx.fillRect(px, py, dotSize, dotSize);
            } else if (intensity > 0.3) {
              staticCtx.globalAlpha = Math.min(0.45, 0.12 + intensity * 0.25);
              staticCtx.fillStyle = "#94A3B8";
              staticCtx.fillRect(px, py, dotSize, dotSize);
            }
          }
        }
      }
      staticCtx.globalAlpha = 1;
    };

    const drawFrame = () => {
      if (width <= 0 || height <= 0) return;

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(staticCanvas, 0, 0, width, height);

      if (prefersReducedMotion) return;

      const maxRadarRadius = Math.max(width, height) * 0.65;
      const radarRadius = (time * 40) % maxRadarRadius;
      const bandMin = radarRadius - 28;
      const bandMax = radarRadius + 28;

      for (let r = 0; r < rows; r++) {
        const py = r * step;
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c;
          const centerDist = centerDistMap[idx];
          if (centerDist <= bandMin || centerDist >= bandMax) continue;

          const boost = (1 - Math.abs(centerDist - radarRadius) / 28) * 0.45;
          const intensity = staticIntensityMap[idx] + boost;
          if (intensity <= bayerThresholdMap[idx]) continue;

          const px = c * step;
          if (centerDist < 145) {
            ctx.globalAlpha = Math.min(0.85, 0.25 + intensity * 0.4);
            ctx.fillStyle = "#1A49C6";
            ctx.fillRect(px, py, dotSize, dotSize);
          } else if (intensity > 0.3) {
            ctx.globalAlpha = Math.min(0.45, 0.12 + intensity * 0.25);
            ctx.fillStyle = "#94A3B8";
            ctx.fillRect(px, py, dotSize, dotSize);
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      recomputeStaticField();
      drawFrame();
    };

    const renderLoop = (timestamp: number) => {
      if (!isVisible || prefersReducedMotion) {
        animId = 0;
        return;
      }

      if (lastRender && timestamp - lastRender < FRAME_INTERVAL_MS) {
        animId = requestAnimationFrame(renderLoop);
        return;
      }

      if (lastTimestamp) {
        const delta = Math.min(0.08, (timestamp - lastTimestamp) / 1000);
        time += delta * 1.2;
      }
      lastTimestamp = timestamp;
      lastRender = timestamp;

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
        lastTimestamp = performance.now();
        lastRender = 0;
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
        lastTimestamp = performance.now();
        lastRender = 0;
        animId = requestAnimationFrame(renderLoop);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    if (!prefersReducedMotion) {
      lastTimestamp = performance.now();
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
