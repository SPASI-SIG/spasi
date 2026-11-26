"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_SPASI_STOPS = [
  "#22265E",
  "#2A3378",
  "#3B4EA8",
  "#5766C4",
  "#7785DE",
  "#9BA5E9",
  "#BCC4F1",
  "#DFE4FA",
  "#F8FAFC",
];

const DEFAULT_DIVS = [0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84, 0.94];

interface PrismFusion {
  shape: "crest" | "valley" | "tide" | "slant" | "lens";
  direction: number;
  size: number;
  height: number;
  focus: number;
  position: number;
  blend: number;
  facets: number;
  motion: "expand" | "gather" | "breathe";
  reverse: boolean;
}

interface PrismParams {
  count: number;
  gap: number;
  envelope: "ramp" | "flat";
  fusion: PrismFusion;
}

const DEFAULT_PARAMS: PrismParams = {
  count: 7,
  gap: 0,
  envelope: "ramp",
  fusion: {
    shape: "crest",
    direction: 0,
    size: 95,
    height: 52,
    focus: 50,
    position: 50,
    blend: 50,
    facets: 15,
    motion: "expand",
    reverse: false,
  },
};

const _T_STEPS = 24;
const XN_OFFSET = 0.6;
const AE_BASE_TIME = 20.75;
const MAX_PRISM_W = 240;
const MAX_PRISM_H = 135;
const PRISM_FRAME_INTERVAL_MS = 33;

function srgbToLinear(c: number): number {
  const d = c / 255;
  return d <= 0.04045 ? d / 12.92 : Math.pow((d + 0.055) / 1.055, 2.4);
}

function hexToRgb(hex: string): [number, number, number] {
  const val = parseInt(hex.replace("#", ""), 16);
  return [(val >> 16) & 255, (val >> 8) & 255, val & 255];
}

function rgbToOklab(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgb(hex).map(srgbToLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklabToRgb(l: number, a: number, b: number): [number, number, number] {
  const l_ = Math.pow(l + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m_ = Math.pow(l - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s_ = Math.pow(l - 0.0894841775 * a - 1.291485548 * b, 3);
  const r = 4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_;
  const g = -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_;
  const bl = -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_;
  return [r, g, bl].map((i) => {
    const c = i <= 0.0031308 ? i * 12.92 : 1.055 * Math.pow(Math.max(0, i), 0.4166666666666667) - 0.055;
    return Math.min(255, Math.max(0, Math.round(c * 255)));
  }) as [number, number, number];
}

function interpolateOklab(c1: string, c2: string, t: number): [number, number, number] {
  const o1 = rgbToOklab(c1);
  const o2 = rgbToOklab(c2);
  return oklabToRgb(o1[0] + (o2[0] - o1[0]) * t, o1[1] + (o2[1] - o1[1]) * t, o1[2] + (o2[2] - o1[2]) * t);
}

function getPaletteMidpoints(count: number, divs?: number[]): number[] {
  if (count <= 1) return [50];
  const steps: number[] = [0];
  if (divs && divs.length === count - 1) {
    steps.push(...divs);
  } else {
    for (let i = 1; i < count; i++) steps.push(i / count);
  }
  steps.push(1);
  return Array.from({ length: count }, (_, s) => ((steps[s] + steps[s + 1]) / 2) * 100);
}

function samplePalette(stops: string[], divs: number[] | undefined, n: number): [number, number, number] {
  const m = getPaletteMidpoints(stops.length, divs).map((o) => o / 100);
  if (n <= m[0]) return hexToRgb(stops[0]);
  if (n >= m[m.length - 1]) return hexToRgb(stops[stops.length - 1]);
  for (let o = 0; o < m.length - 1; o++) {
    if (n >= m[o] && n <= m[o + 1]) {
      const s = (n - m[o]) / Math.max(1e-6, m[o + 1] - m[o]);
      return interpolateOklab(stops[o], stops[o + 1], s);
    }
  }
  return hexToRgb(stops[stops.length - 1]);
}

function smoothstep(val: number): number {
  const t = Math.min(1, Math.max(0, val));
  return t * t * (3 - 2 * t);
}

function sampleRgbLut(lut: [number, number, number][], t: number): [number, number, number] {
  const n = Math.max(0, Math.min(1, t)) * (lut.length - 1);
  const a = Math.floor(n);
  const o = lut[a];
  const s = lut[Math.min(a + 1, lut.length - 1)];
  const r = n - a;
  return [o[0] + (s[0] - o[0]) * r, o[1] + (s[1] - o[1]) * r, o[2] + (s[2] - o[2]) * r];
}

interface SlatData {
  start: number;
  end: number;
  colors: string[];
}

function generatePrismSlats(
  params: PrismParams,
  time: number,
  lut: [number, number, number][],
  baseColor: [number, number, number]
): SlatData[] {
  const count = Math.max(3, Math.min(16, Math.round(params.count)));
  const fusion = params.fusion;
  const rate = fusion.motion === "breathe" ? AE_BASE_TIME * 0.48 : time * 0.48 * (fusion.motion === "gather" ? -1 : 1);
  const progress = smoothstep((time - AE_BASE_TIME + XN_OFFSET) / XN_OFFSET);
  const easeOut = 1 - Math.pow(1 - progress, 3);

  const slats: SlatData[] = [];
  const minIdx = Math.floor(-rate);
  const maxIdx = Math.ceil(count - rate);

  for (const dir of [-1, 1]) {
    for (let b = minIdx; b < maxIdx; b++) {
      const h = Math.max(0, (b + rate) / count);
      const g = Math.min(1, (b + 1 + rate) / count);
      if (g <= h) continue;

      const v = dir < 0 ? (1 - g) / 2 : (1 + h) / 2;
      const L = dir < 0 ? (1 - h) / 2 : (1 + g) / 2;
      const mid = (v + L) / 2;
      const spanNorm = ((mid - fusion.focus / 100) * 2) / (fusion.size / 100);
      const curve = 0.5 - 0.5 * Math.cos(Math.min(1, Math.abs(spanNorm)) * Math.PI);
      const shapeCurve =
        fusion.shape === "valley"
          ? 1 - curve
          : fusion.shape === "tide"
          ? 0.5 + 0.34 * Math.sin(spanNorm * Math.PI * 1.3 + 0.6) + 0.14 * Math.sin(spanNorm * Math.PI * 2.1 - 0.8)
          : fusion.shape === "slant"
          ? smoothstep(0.5 + spanNorm * 0.5)
          : curve;

      const motionWobble = (fusion.motion === "breathe" ? 0.045 : 0.015) * Math.sin(time * 0.32);
      const posShift = (fusion.position - 50) * 0.009;
      const amplitude = 0.28 + shapeCurve * (fusion.height * 0.006) + (fusion.shape === "lens" ? 0 : posShift) + motionWobble;
      const facetNoise = (0.025 * Math.sin(b * 1.8) + 0.012 * Math.sin(b * 0.73 + time * 0.24)) * (fusion.facets / 35);
      const centerDist = Math.abs(mid - 0.5) * 2;
      const alphaBlend = progress >= 1 ? 1 : progress * (1 - smoothstep((centerDist - easeOut) / 0.16));

      const colors: string[] = [];
      for (let s = 0; s < _T_STEPS; s++) {
        const stepNorm = s / (_T_STEPS - 1);
        const lensCoord = fusion.shape === "lens" ? Math.abs(stepNorm - 0.5 - posShift) * 2 : stepNorm;
        const blendWidth = 0.22 + fusion.blend * 0.008;
        const blendProfile = smoothstep((lensCoord - amplitude + 0.22) / blendWidth);
        const floorVal = fusion.shape === "lens" ? 0.16 : 0.02;
        const colorT = Math.min(1, Math.max(0, floorVal + (0.98 - floorVal) * blendProfile + facetNoise));
        const rgb = sampleRgbLut(lut, fusion.reverse ? 1 - colorT : colorT);

        const r = Math.round(baseColor[0] + (rgb[0] - baseColor[0]) * alphaBlend);
        const gVal = Math.round(baseColor[1] + (rgb[1] - baseColor[1]) * alphaBlend);
        const bVal = Math.round(baseColor[2] + (rgb[2] - baseColor[2]) * alphaBlend);
        colors.push(`rgb(${r},${gVal},${bVal})`);
      }

      slats.push({ start: v, end: L, colors });
    }
  }

  return slats.sort((a, b) => a.start - b.start);
}

function getTransformMatrix(w: number, h: number, dir: number): [number, number, number, number, number, number] {
  switch (dir) {
    case 1:
      return [0, h, -w, 0, w, 0];
    case 2:
      return [-w, 0, 0, -h, w, h];
    case 3:
      return [0, -h, w, 0, 0, h];
    default:
      return [w, 0, 0, h, 0, 0];
  }
}

function renderPrismFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  params: PrismParams,
  time: number,
  lut: [number, number, number][],
  baseRgb: [number, number, number]
) {
  const fusion = params.fusion;
  ctx.fillStyle = `rgb(${baseRgb[0]},${baseRgb[1]},${baseRgb[2]})`;
  ctx.fillRect(0, 0, width, height);

  const stepOverlap = 1 / (fusion.direction % 2 ? height : width);
  ctx.save();
  ctx.transform(...getTransformMatrix(width, height, fusion.direction));

  const slats = generatePrismSlats(params, time, lut, baseRgb);
  for (const slat of slats) {
    const grad = ctx.createLinearGradient(0, 0, 0, 1);
    const len = slat.colors.length;
    for (let p = 0; p < len; p++) {
      grad.addColorStop(p / (len - 1), slat.colors[p]);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(slat.start, 0, slat.end - slat.start + stepOverlap, 1);
  }
  ctx.restore();
}

interface BlueHourPrismProps {
  className?: string;
  speed?: number;
  stops?: string[];
  opacity?: number;
}

export function BlueHourPrism({
  className = "",
  speed = 40,
  stops = DEFAULT_SPASI_STOPS,
  opacity = 0.45,
}: BlueHourPrismProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const timeRef = useRef<number>(AE_BASE_TIME);
  const isVisibleRef = useRef<boolean>(true);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const lut = useMemo(
    () => Array.from({ length: 256 }, (_, i) => samplePalette(stops, DEFAULT_DIVS, i / 255)),
    [stops]
  );
  const baseRgb = useMemo(
    () => samplePalette(stops, DEFAULT_DIVS, DEFAULT_PARAMS.fusion.reverse ? 1 : 0),
    [stops]
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let animId = 0;
    let lastTimestamp = 0;
    let lastRender = 0;

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      const aspect = rect.height / Math.max(1, rect.width);
      const w = Math.max(1, Math.min(MAX_PRISM_W, Math.round(rect.width || MAX_PRISM_W)));
      const h = Math.max(1, Math.min(MAX_PRISM_H, Math.round(w * aspect)));

      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      renderPrismFrame(ctx, canvas.width, canvas.height, DEFAULT_PARAMS, timeRef.current, lut, baseRgb);
    };

    handleResize();

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isVisibleRef.current = entry.isIntersecting;
      if (!isVisibleRef.current && animId) {
        cancelAnimationFrame(animId);
        animId = 0;
      } else if (isVisibleRef.current && !animId && !prefersReducedMotion && speed > 0) {
        lastTimestamp = performance.now();
        lastRender = 0;
        animId = requestAnimationFrame(animateLoop);
      }
    });
    intersectionObserver.observe(container);

    const handleVisibility = () => {
      if (document.hidden) {
        if (animId) {
          cancelAnimationFrame(animId);
          animId = 0;
        }
      } else if (isVisibleRef.current && !prefersReducedMotion && speed > 0 && !animId) {
        lastTimestamp = performance.now();
        lastRender = 0;
        animId = requestAnimationFrame(animateLoop);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    const animateLoop = (timestamp: number) => {
      if (prefersReducedMotion || speed <= 0 || !isVisibleRef.current) {
        animId = 0;
        return;
      }

      if (lastRender && timestamp - lastRender < PRISM_FRAME_INTERVAL_MS) {
        animId = requestAnimationFrame(animateLoop);
        return;
      }

      if (lastTimestamp) {
        const delta = Math.min(0.08, (timestamp - lastTimestamp) / 1000);
        timeRef.current += (speed / 100) * 1.2 * delta;
      }
      lastTimestamp = timestamp;
      lastRender = timestamp;

      renderPrismFrame(ctx, canvas.width, canvas.height, DEFAULT_PARAMS, timeRef.current, lut, baseRgb);
      animId = requestAnimationFrame(animateLoop);
    };

    if (!prefersReducedMotion && speed > 0) {
      lastTimestamp = performance.now();
      animId = requestAnimationFrame(animateLoop);
    } else {
      renderPrismFrame(ctx, canvas.width, canvas.height, DEFAULT_PARAMS, timeRef.current, lut, baseRgb);
    }

    return () => {
      if (animId) cancelAnimationFrame(animId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [speed, prefersReducedMotion, lut, baseRgb]);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
      style={{ opacity }}
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="h-full w-full object-cover filter blur-[20px] sm:blur-[28px]"
        style={{ transform: "scale(1.08)" }}
      />
    </div>
  );
}
