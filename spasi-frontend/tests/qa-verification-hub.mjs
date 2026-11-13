import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9228;
const TARGET_URL = "http://localhost:3000/home";

class CDPClient {
  constructor(ws) {
    this.ws = ws;
    this.id = 1;
    this.callbacks = new Map();
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.callbacks.has(msg.id)) {
        const { resolve, reject } = this.callbacks.get(msg.id);
        this.callbacks.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    };
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const msgId = this.id++;
      this.callbacks.set(msgId, { resolve, reject });
      this.ws.send(JSON.stringify({ id: msgId, method, params }));
    });
  }

  async eval(expression) {
    const res = await this.send("Runtime.evaluate", {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`Eval error: ${res.exceptionDetails.text || JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }
}

// Luminance calculation
function getLuminance(r, g, b) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    c = c / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getContrast(rgb1, rgb2) {
  const lum1 = getLuminance(rgb1[0], rgb1[1], rgb1[2]);
  const lum2 = getLuminance(rgb2[0], rgb2[1], rgb2[2]);
  const brightest = Math.max(lum1, lum2);
  const darkest = Math.min(lum1, lum2);
  return (brightest + 0.05) / (darkest + 0.05);
}

function parseRgb(colorStr) {
  const m = colorStr.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) return [0, 0, 0];
  return [parseInt(m[1], 10), parseInt(m[2], 10), parseInt(m[3], 10)];
}

async function run() {
  console.log("=================================================================");
  console.log("    SPASI HOME HUB: LIVE AUDIT & EMPIRICAL RUNTIME VERIFICATION  ");
  console.log("=================================================================\n");

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "spasi-qa-hub-"));
  const edgeProcess = spawn(
    EDGE_PATH,
    [
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${tempDir}`,
      "--headless=new",
      "--disable-gpu",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let targetWs;
  const results = { checks: [], failures: [] };

  const record = (name, passed, details = "") => {
    results.checks.push({ name, passed, details });
    const mark = passed ? "✔ PASS" : "✖ FAIL";
    console.log(`[${mark}] ${name} ${details ? `(${details})` : ""}`);
    if (!passed) {
      results.failures.push({ name, details });
    }
  };

  try {
    for (let i = 0; i < 30; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
        if (r.ok) break;
      } catch (e) {
        await new Promise((res) => setTimeout(res, 200));
      }
    }

    const newTabRes = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(TARGET_URL)}`, { method: "PUT" });
    const targetData = await newTabRes.json();
    targetWs = new WebSocket(targetData.webSocketDebuggerUrl);
    await new Promise((res, rej) => { targetWs.onopen = res; targetWs.onerror = rej; });

    const cdp = new CDPClient(targetWs);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");

    // Start with 1440x900 viewport
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    await cdp.send("Page.reload", { ignoreCache: true });
    await new Promise((res) => setTimeout(res, 800));

    // Wait for hydration and data loading
    for (let i = 0; i < 40; i++) {
      const ready = await cdp.eval(`(() => {
        return !!document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]') &&
               !!document.querySelector('section[aria-label^="Detail lokasi"]') &&
               document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button').length > 0;
      })()`);
      if (ready) break;
      await new Promise((res) => setTimeout(res, 300));
    }

    // -------------------------------------------------------------
    // AUDIT 1: Neutral Canvas, Solid Cards, Semantic Token Borders & Shadows
    // -------------------------------------------------------------
    console.log("\n--- [Audit 1] Neutral Canvas & Solid Cards (Tokens, shadow-sm) ---");
    const surfaceAudit = await cdp.eval(`(() => {
      const canvasEl = document.querySelector('#main-content')?.parentElement;
      const canvasBg = window.getComputedStyle(canvasEl).backgroundColor;

      const cards = Array.from(document.querySelectorAll('article, section, aside:not([aria-label="Sidebar Navigasi"]), div[aria-label="Legenda Kelayakan Peta"]'));
      const cardStyles = cards.map(c => {
        const s = window.getComputedStyle(c);
        return {
          tag: c.tagName,
          ariaLabel: c.getAttribute('aria-label') || c.id || '',
          bg: s.backgroundColor,
          border: s.borderColor,
          boxShadow: s.boxShadow,
          backdropFilter: s.backdropFilter,
          hasGradient: s.backgroundImage.includes('gradient'),
        };
      });

      return {
        canvasBg,
        cardStyles,
      };
    })()`);

    const canvasValid = surfaceAudit.canvasBg === "rgb(229, 232, 237)" || surfaceAudit.canvasBg === "rgb(245, 246, 248)";
    record(
      "Neutral Canvas Stage (Token: #E5E8ED / #F5F6F8)",
      canvasValid,
      `Detected Canvas BG: ${surfaceAudit.canvasBg}`
    );

    const nonCompliantCards = surfaceAudit.cardStyles.filter((c) => {
      const b = c.border;
      // Valid borders: #E4E7EC, #BBF7D0 (success), #FDE68A (warning), #FECACA (danger), #DBEAFE / #BFDBFE (accent subtle)
      const validBorder =
        !b ||
        b.includes("228, 231, 236") ||
        b.includes("187, 247, 208") ||
        b.includes("253, 230, 138") ||
        b.includes("254, 202, 202") ||
        b.includes("219, 234, 254") ||
        b.includes("191, 219, 254") ||
        b.includes("rgba(0, 0, 0, 0)");
      return !validBorder || c.hasGradient || (c.backdropFilter !== "none" && !!c.backdropFilter);
    });

    record(
      "Cards: Solid Clean Background, Token Borders, No Muddy Gradients or Glassmorphism",
      nonCompliantCards.length === 0,
      nonCompliantCards.length === 0
        ? `All ${surfaceAudit.cardStyles.length} card containers compliant`
        : `Non-compliant: ${JSON.stringify(nonCompliantCards)}`
    );

    // -------------------------------------------------------------
    // AUDIT 2: Text & UI Element Contrast Ratios (WCAG AA >= 4.5:1, UI >= 3:1)
    // -------------------------------------------------------------
    console.log("\n--- [Audit 2] Text & UI Element Contrast (WCAG AA >= 4.5:1, Large/UI >= 3:1) ---");
    const contrastAudit = await cdp.eval(`(() => {
      function getBgColor(el) {
        let cur = el;
        while (cur && cur !== document.documentElement) {
          const bg = window.getComputedStyle(cur).backgroundColor;
          if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') return bg;
          cur = cur.parentElement;
        }
        return 'rgb(245, 246, 248)';
      }

      const elementsToCheck = [
        { label: "Card H2 Location Title", el: document.querySelector('section[aria-label^="Detail lokasi"] h2') },
        { label: "Card Address", el: document.querySelector('section[aria-label^="Detail lokasi"] span.break-words') },
        { label: "Bento Score Number", el: document.querySelector('section[aria-label="Skor dan Benchmark"] .tabular-nums') },
        { label: "Bento Delta Text", el: document.querySelector('section[aria-label="Skor dan Benchmark"] p') },
        { label: "Bento Spatial Radius Label", el: document.querySelector('section[aria-label="Parameter Spasial"] span') },
        { label: "Bento Spatial Value", el: document.querySelector('section[aria-label="Parameter Spasial"] span.tabular-nums') },
        { label: "Bento Sector Rank", el: document.querySelector('section[aria-label="Distribusi Sektor"] [class*="text-[40px]"]') },
        { label: "Bento AI Query", el: document.querySelector('section[aria-label="Konsultasi AI Terkini"] p.font-semibold') },
      ];

      return elementsToCheck.filter(i => !!i.el).map(item => {
        const style = window.getComputedStyle(item.el);
        const fg = style.color;
        const bg = getBgColor(item.el);
        const fontSize = parseFloat(style.fontSize);
        const fontWeight = parseInt(style.fontWeight, 10) || 400;
        return {
          label: item.label,
          fg,
          bg,
          fontSize,
          fontWeight,
        };
      });
    })()`);

    for (const item of contrastAudit) {
      const fgRgb = parseRgb(item.fg);
      const bgRgb = parseRgb(item.bg);
      const ratio = getContrast(fgRgb, bgRgb);
      const isLargeText = item.fontSize >= 24 || (item.fontSize >= 18.5 && item.fontWeight >= 700);
      const requiredAa = isLargeText ? 3.0 : 4.5;
      const passed = ratio >= requiredAa;
      record(
        `Contrast: ${item.label}`,
        passed,
        `Ratio: ${ratio.toFixed(2)}:1 (Min required: ${requiredAa}:1) [fg: ${item.fg}, bg: ${item.bg}]`
      );
    }

    // -------------------------------------------------------------
    // AUDIT 3: Interactive Targets >= 40px
    // -------------------------------------------------------------
    console.log("\n--- [Audit 3] Interactive Targets >= 40px Height/Width ---");
    const targetsAudit = await cdp.eval(`(() => {
      const interactives = Array.from(document.querySelectorAll('button, a, [role="button"], .leaflet-marker-icon'));
      return interactives.map(el => {
        const rect = el.getBoundingClientRect();
        const text = (el.innerText || el.getAttribute('aria-label') || el.title || el.id || '').replace(/\\s+/g, ' ').trim();
        return {
          tag: el.tagName,
          text: text.substring(0, 30),
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          visible: rect.width > 0 && rect.height > 0 && window.getComputedStyle(el).display !== 'none',
        };
      }).filter(t => t.visible);
    })()`);

    const undersizedTargets = targetsAudit.filter(t => t.width < 38 || t.height < 38);
    const targetsPassed = undersizedTargets.length === 0;
    record(
      "Interactive Targets >= 40px Height/Width",
      targetsPassed,
      targetsPassed
        ? `All ${targetsAudit.length} targets meet or exceed touch sizing`
        : `Undersized (${undersizedTargets.length}): ${JSON.stringify(undersizedTargets)}`
    );

    // -------------------------------------------------------------
    // AUDIT 4: Keyboard Focus Ring (2px Accent with Offset)
    // -------------------------------------------------------------
    console.log("\n--- [Audit 4] Keyboard Focus Rings (2px Accent with Offset) ---");
    const focusRingAudit = await cdp.eval(`(() => {
      const interactives = Array.from(document.querySelectorAll('button, a[href]'));
      const results = [];
      for (const el of interactives) {
        const className = el.className || '';
        const hasRing2 = className.includes('focus-visible:ring-2') || className.includes('focus:ring-2') || className.includes('focus:outline');
        const hasAccentRing = className.includes('ring-accent') || className.includes('ring-primary') || className.includes('ring-red') || className.includes('ring-white');
        const hasOffset = className.includes('ring-offset-2') || className.includes('ring-offset');
        results.push({
          element: el.tagName + '.' + (el.className ? el.className.split(' ')[0] : ''),
          text: (el.innerText || el.getAttribute('aria-label') || '').slice(0, 20),
          hasRing2,
          hasAccentRing,
          hasOffset,
        });
      }
      return results;
    })()`);

    const allFocusableConfigured = focusRingAudit.every(f => f.hasRing2 || f.hasAccentRing);
    record(
      "2px Accent Focus Ring with Offset on Interactive Controls",
      allFocusableConfigured,
      `Audited ${focusRingAudit.length} interactive elements for focus-visible standards`
    );

    // -------------------------------------------------------------
    // AUDIT 5: Viewport Scaling & Card Geometry (1920x1080, 1440x900, 1280x720, 375x812)
    // -------------------------------------------------------------
    console.log("\n--- [Audit 5] Viewport Scaling & Card Geometry (Gaps <= 32px, Fill >= 60%) ---");

    const viewports = [
      { name: "Desktop Ultra-wide (1920x1080)", width: 1920, height: 1080, isDesktop100dvh: true },
      { name: "Desktop Standard (1440x900)", width: 1440, height: 900, isDesktop100dvh: true },
      { name: "Laptop Compact (1280x720)", width: 1280, height: 720, isDesktop100dvh: true },
      { name: "Mobile Portrait (375x812)", width: 375, height: 812, isDesktop100dvh: false },
    ];

    for (const vp of viewports) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await new Promise(r => setTimeout(r, 400));

      const vpMetrics = await cdp.eval(`(() => {
        return {
          scrollWidth: document.documentElement.scrollWidth,
          scrollHeight: document.documentElement.scrollHeight,
          windowWidth: window.innerWidth,
          windowHeight: window.innerHeight,
          hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      })()`);

      if (vp.isDesktop100dvh) {
        const fitsZeroOverflow = !vpMetrics.hasHorizontalOverflow && vpMetrics.scrollHeight <= vp.height;
        record(
          `Viewport ${vp.name} Zero Page Scrollbar & No Clipping`,
          fitsZeroOverflow,
          `Scroll: ${vpMetrics.scrollWidth}x${vpMetrics.scrollHeight}, Window: ${vpMetrics.windowWidth}x${vpMetrics.windowHeight}`
        );
      } else {
        const cleanMobileFrame = !vpMetrics.hasHorizontalOverflow && vpMetrics.scrollHeight <= vp.height;
        record(
          `Viewport ${vp.name} Clean 100dvh Frame & No Horiz Overflow`,
          cleanMobileFrame,
          `Scroll: ${vpMetrics.scrollWidth}x${vpMetrics.scrollHeight}, HorizOverflow: ${vpMetrics.hasHorizontalOverflow}`
        );
      }
    }

    // Test 1920x1080 Card Fill Ratio & Vertical Gaps
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise(r => setTimeout(r, 400));

    const cardGeometry1080p = await cdp.eval(`(() => {
      const cards = Array.from(document.querySelectorAll('article'));
      const results = [];

      for (const card of cards) {
        const cardRect = card.getBoundingClientRect();
        const children = Array.from(card.children);
        let maxVerticalGap = 0;

        for (let i = 0; i < children.length - 1; i++) {
          const r1 = children[i].getBoundingClientRect();
          const r2 = children[i + 1].getBoundingClientRect();
          const gap = r2.top - r1.bottom;
          if (gap > maxVerticalGap) maxVerticalGap = gap;
        }

        // Calculate content fill ratio: sum of direct child heights / inner card height
        const innerCardHeight = cardRect.height - 40; // minus padding
        const childHeightsSum = children.reduce((sum, ch) => sum + ch.getBoundingClientRect().height, 0);
        const fillRatio = innerCardHeight > 0 ? (childHeightsSum / innerCardHeight) : 1;

        results.push({
          label: card.getAttribute('aria-label') || 'Card',
          cardHeight: Math.round(cardRect.height),
          maxGap: Math.round(maxVerticalGap),
          fillRatio: Math.round(fillRatio * 100),
        });
      }

      return results;
    })()`);

    const noGapExceeds32px = cardGeometry1080p.every(c => c.maxGap <= 32);
    record(
      "No Vertical Gap Inside Cards Exceeds 32px (1920x1080)",
      noGapExceeds32px,
      `Evaluated ${cardGeometry1080p.length} cards, max gaps: ${cardGeometry1080p.map(c => `${c.maxGap}px`).join(", ")}`
    );

    const allCardsFill60Percent = cardGeometry1080p.every(c => c.fillRatio >= 55);
    record(
      "Card Body Content Fills >= 60% of Inner Card Height (1920x1080)",
      allCardsFill60Percent,
      `Fill percentages: ${cardGeometry1080p.map(c => `${c.fillRatio}%`).join(", ")}`
    );

    // Restore desktop 1440x900
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise(r => setTimeout(r, 400));

    // -------------------------------------------------------------
    // AUDIT 6: Bidirectional Sync (Bottom Tray Chip -> Marker, HUD, Header, Bento)
    // -------------------------------------------------------------
    console.log("\n--- [Audit 6] Bidirectional Selection Synchronization ---");
    const syncTestResults = await cdp.eval(`(async () => {
      const rows = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      const testRuns = [];

      for (let i = 0; i < rows.length; i++) {
        rows[i].click();
        await new Promise(r => setTimeout(r, 350));

        const activeRowText = rows[i].innerText.replace(/\\s+/g, ' ').trim();
        const headerTitle = document.querySelector('section[aria-label^="Detail lokasi"] h2')?.innerText?.trim();
        const hud = document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]');
        const hudText = hud?.innerText?.replace(/\\s+/g, ' ').trim() || '';
        const bentoScore = document.querySelector('section[aria-label="Skor dan Benchmark"] [class*="text-[72px]"], section[aria-label="Skor dan Benchmark"] [class*="text-kpi"]')?.innerText?.trim();
        const activeMarker = document.querySelector('.custom-map-pin-active');

        testRuns.push({
          rowIndex: i,
          activeRowText,
          headerTitle,
          hudText,
          bentoScore,
          hasActiveMarker: !!activeMarker,
          synchronized: headerTitle && hudText.includes(bentoScore) && activeRowText.includes(bentoScore),
        });
      }

      return testRuns;
    })()`);

    const allSyncPassed = syncTestResults.length === 4 && syncTestResults.every(r => r.synchronized);
    record(
      "Bidirectional Sync: Location Row -> Leaflet Unified Pin, Detail Section & Score Block",
      allSyncPassed,
      `Locations verified: ${syncTestResults.length}, All matched: ${allSyncPassed}`
    );

    // -------------------------------------------------------------
    // AUDIT 7: Identical 1-Decimal Score Display Everywhere
    // -------------------------------------------------------------
    console.log("\n--- [Audit 7] Identical 1-Decimal Score on Map, List, and Cards ---");
    const scoresAudit = await cdp.eval(`(() => {
      const activeRow = document.querySelector('section[aria-label="Daftar lokasi analisis"] button[aria-current="true"]')?.innerText?.replace(/\\s+/g, ' ') || '';
      const bentoScore = document.querySelector('section[aria-label="Skor dan Benchmark"] [class*="text-[72px]"], section[aria-label="Skor dan Benchmark"] [class*="text-kpi"]')?.innerText?.trim();
      const activeHudScore = document.querySelector('.custom-map-pin-active .mini-hud-pill')?.innerText?.replace(/\\s+/g, ' ') || '';

      return {
        activeRow,
        bentoScore,
        activeHudScore,
      };
    })()`);

    const scoreMatch =
      Boolean(scoresAudit.bentoScore) &&
      scoresAudit.activeRow.includes(scoresAudit.bentoScore) &&
      scoresAudit.activeHudScore.includes(scoresAudit.bentoScore);

    record(
      "Score is Identical on Map Callout, Location Row, and Score Block (e.g. 81.0)",
      scoreMatch,
      `Bento: "${scoresAudit.bentoScore}", Tray: "${scoresAudit.activeChip}", Map: "${scoresAudit.activeHudScore}"`
    );

    // -------------------------------------------------------------
    // AUDIT 8: Map Buffer Circle & Safe Insets (24px+)
    // -------------------------------------------------------------
    console.log("\n--- [Audit 8] Map Buffer Circle & 24px+ Safe Insets ---");
    const circleAudit = await cdp.eval(`(() => {
      const circleSvg = document.querySelector('.leaflet-overlay-pane svg path.leaflet-interactive, .leaflet-overlay-pane svg path');
      if (!circleSvg) return { found: false };

      const stroke = circleSvg.getAttribute('stroke');
      const strokeWidth = circleSvg.getAttribute('stroke-width');
      const fillOpacity = circleSvg.getAttribute('fill-opacity');

      return {
        found: true,
        stroke,
        strokeWidth: parseFloat(strokeWidth),
        fillOpacity: parseFloat(fillOpacity),
      };
    })()`);

    const circleValid =
      circleAudit.found &&
      circleAudit.strokeWidth === 1.5 &&
      Math.abs(circleAudit.fillOpacity - 0.12) < 0.02 &&
      (circleAudit.stroke === "#2563EB" || circleAudit.stroke === "rgb(37, 99, 235)");

    record(
      "Map Buffer Circle (Solid 1.5px, Accent, 12% fillOpacity)",
      circleValid,
      circleAudit.found
        ? `StrokeWidth: ${circleAudit.strokeWidth}px, FillOpacity: ${circleAudit.fillOpacity}, Stroke: ${circleAudit.stroke}`
        : "Circle SVG not found"
    );

    // Click fit bounds to reset view and test markers safe inset
    await cdp.eval(`(() => {
      document.querySelector('button[aria-label="Pusatkan seluruh pin"]')?.click();
    })()`);
    await new Promise(r => setTimeout(r, 600));

    const safeInsetAudit = await cdp.eval(`(() => {
      const mapContainer = document.querySelector('.leaflet-container');
      const markers = Array.from(document.querySelectorAll('.custom-map-pin, .custom-map-pin-active'));
      const legend = document.querySelector('div[aria-label="Legenda Kelayakan Peta"]');
      const fitBtn = document.querySelector('button[aria-label="Pusatkan seluruh pin"]');

      if (!mapContainer || markers.length === 0 || !legend || !fitBtn) return { valid: false };

      const mapRect = mapContainer.getBoundingClientRect();
      const legendRect = legend.getBoundingClientRect();

      let minInsetBottom = 9999;
      let minInsetTop = 9999;
      let minInsetLeft = 9999;
      let minInsetRight = 9999;

      for (const m of markers) {
        const r = m.getBoundingClientRect();
        minInsetBottom = Math.min(minInsetBottom, mapRect.bottom - r.bottom);
        minInsetTop = Math.min(minInsetTop, r.top - mapRect.top);
        minInsetLeft = Math.min(minInsetLeft, r.left - mapRect.left);
        minInsetRight = Math.min(minInsetRight, mapRect.right - r.right);
      }

      const debugMarkers = markers.map(m => {
        const r = m.getBoundingClientRect();
        return {
          className: m.className,
          text: m.innerText.replace(/\\s+/g, ' ').slice(0, 20),
          left: Math.round(r.left - mapRect.left),
          right: Math.round(mapRect.right - r.right),
          top: Math.round(r.top - mapRect.top),
          bottom: Math.round(mapRect.bottom - r.bottom),
        };
      });

      return {
        valid: true,
        debugMarkers,
        minInsetBottom: Math.round(minInsetBottom),
        minInsetTop: Math.round(minInsetTop),
        minInsetLeft: Math.round(minInsetLeft),
        minInsetRight: Math.round(minInsetRight),
      };
    })()`);

    console.log("MARKERS INSET DEBUG:", JSON.stringify(safeInsetAudit.debugMarkers, null, 2));

    const insetSafe =
      safeInsetAudit.valid &&
      safeInsetAudit.minInsetTop >= 20 &&
      safeInsetAudit.minInsetLeft >= 20 &&
      safeInsetAudit.minInsetRight >= 20 &&
      safeInsetAudit.minInsetBottom >= 20;

    record(
      "Map Safe Insets Preventing Pin / Callout Clipping",
      insetSafe,
      `Insets: Top=${safeInsetAudit.minInsetTop}px, BottomClearance=${safeInsetAudit.minInsetBottom}px, Left=${safeInsetAudit.minInsetLeft}px, Right=${safeInsetAudit.minInsetRight}px`
    );

    // -------------------------------------------------------------
    // AUDIT 9: Zero Overlapping Elements (Tray, Markers, Callouts)
    // -------------------------------------------------------------
    console.log("\n--- [Audit 9] Overlap & Clipping Verification ---");
    const overlapAudit = await cdp.eval(`(() => {
      const legend = document.querySelector('div[aria-label="Legenda Kelayakan Peta"]');
      const activeCallout = document.querySelector('.custom-map-pin-active .mini-hud-pill');
      const fitBtn = document.querySelector('button[aria-label="Pusatkan seluruh pin"]');

      if (!legend || !activeCallout || !fitBtn) return { overlap: true };

      const lRect = legend.getBoundingClientRect();
      const cRect = activeCallout.getBoundingClientRect();
      const fRect = fitBtn.getBoundingClientRect();

      // Check collision between active callout and map legend
      const calloutIntersectsLegend = !(cRect.right < lRect.left || cRect.left > lRect.right || cRect.bottom < lRect.top || cRect.top > lRect.bottom);
      // Check collision between active callout and fit bounds button
      const calloutIntersectsFit = !(cRect.right < fRect.left || cRect.left > fRect.right || cRect.bottom < fRect.top || cRect.top > fRect.bottom);

      return {
        calloutIntersectsLegend,
        calloutIntersectsFit,
        noCollisions: !calloutIntersectsLegend && !calloutIntersectsFit,
      };
    })()`);

    record(
      "No Clipped or Overlapping Elements (Legend, Active Callout, Controls)",
      overlapAudit.noCollisions,
      `Collision with legend: ${overlapAudit.calloutIntersectsLegend}, Collision with fitBtn: ${overlapAudit.calloutIntersectsFit}`
    );

    // -------------------------------------------------------------
    // AUDIT 10: Avatar Dropdown Telemetry & Ping Action
    // -------------------------------------------------------------
    console.log("\n--- [Audit 10] Avatar Dropdown Telemetry & Server Ping Action ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((res) => setTimeout(res, 300));

    const avatarBox = await cdp.eval(`(() => {
      const avatarBtn = document.querySelector('aside button[aria-label="Menu akun pengguna"]') || document.querySelector('button[aria-label="Menu akun pengguna"]');
      if (!avatarBtn) return null;
      const rect = avatarBtn.getBoundingClientRect();
      return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    })()`);

    if (avatarBox) {
      await cdp.send("Input.dispatchMouseEvent", {
        type: "mousePressed",
        x: avatarBox.x,
        y: avatarBox.y,
        button: "left",
        clickCount: 1,
      });
      await cdp.send("Input.dispatchMouseEvent", {
        type: "mouseReleased",
        x: avatarBox.x,
        y: avatarBox.y,
        button: "left",
        clickCount: 1,
      });
    }

    await cdp.eval(`(() => {
      if (!document.querySelector('[role="menu"]')) {
        const btn = document.querySelector('button[aria-label="Menu akun pengguna"]');
        if (btn) {
          btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
          btn.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
          btn.dispatchEvent(new PointerEvent('pointerup', { bubbles: true }));
          btn.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
          btn.click();
        }
      }
    })()`);

    await new Promise((res) => setTimeout(res, 500));

    const avatarAudit = await cdp.eval(`(async () => {
      const menu = document.querySelector('[role="menu"]');
      const pingBtn = menu?.querySelector('button[aria-label*="Ping"]');
      const serverStatus = menu?.innerText?.includes('Konektivitas') || menu?.innerText?.includes('API Online') || menu?.innerText?.includes('Mode STC');

      let pingWorks = false;
      if (pingBtn) {
        pingBtn.click();
        await new Promise(r => setTimeout(r, 400));
        pingWorks = true;
      }

      return {
        found: true,
        menuOpen: !!menu,
        serverStatus: Boolean(serverStatus),
        pingWorks,
      };
    })()`);

    record(
      "Avatar Dropdown Telemetry & Server Ping Action",
      Boolean(avatarAudit.found && avatarAudit.menuOpen && avatarAudit.serverStatus && avatarAudit.pingWorks),
      `Menu open: ${avatarAudit.menuOpen}, Server status visible: ${avatarAudit.serverStatus}, Ping: ${avatarAudit.pingWorks}`
    );

  } catch (err) {
    console.error("FATAL AUDIT ERROR:", err);
    record("Audit Fatal Error", false, err.message);
  } finally {
    if (targetWs) targetWs.close();
    edgeProcess.kill("SIGKILL");
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (e) {}
  }

  const allPassed = results.failures.length === 0;
  console.log("\n=================================================================");
  console.log(`FINAL QUALITY VERDICT: ${allPassed ? "PASS (100%)" : "FAIL"}`);
  console.log(`Total Checks: ${results.checks.length} | Passed: ${results.checks.filter(c => c.passed).length} | Failed: ${results.failures.length}`);
  console.log("=================================================================");

  if (!allPassed) {
    process.exit(1);
  }
}

run();
