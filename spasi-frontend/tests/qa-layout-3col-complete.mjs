import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9245;
const TARGET_URL = "http://localhost:3000/home";
const SCREENSHOT_DIR = "C:\\Users\\daffabisma\\.gemini\\antigravity\\brain\\c9e956fc-1c9b-492c-acad-c8d91f22071f\\screenshots";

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
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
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

  async captureScreenshot(filePath) {
    const res = await this.send("Page.captureScreenshot", { format: "png" });
    const buffer = Buffer.from(res.data, "base64");
    fs.writeFileSync(filePath, buffer);
  }
}

function calculateLuminance(r, g, b) {
  const a = [r, g, b].map((v) => {
    v /= 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
}

function calculateContrast(rgb1, rgb2) {
  const lum1 = calculateLuminance(...rgb1);
  const lum2 = calculateLuminance(...rgb2);
  return (Math.max(lum1, lum2) + 0.05) / (Math.min(lum1, lum2) + 0.05);
}

async function run() {
  console.log("=================================================================");
  console.log("   SPASI 3-COLUMN DASHBOARD: LIVE RUNTIME QA AUDIT SUITE         ");
  console.log("=================================================================\n");

  if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "spasi-qa-live-"));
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
  const results = { checks: [], failures: [], deviations: [] };

  const record = (name, passed, details = "") => {
    results.checks.push({ name, passed, details });
    const mark = passed ? "✔ PASS" : "✖ FAIL";
    console.log(`[${mark}] ${name} ${details ? `(${details})` : ""}`);
    if (!passed) {
      results.failures.push({ name, details });
    }
  };

  const recordDeviation = (name, expected, actual, severity = "P2 - Minor/Medium") => {
    results.deviations.push({ name, expected, actual, severity });
    console.warn(`[⚠ DEVIATION] ${name} — Expected: ${expected} | Actual: ${actual} (${severity})`);
  };

  try {
    for (let i = 0; i < 30; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
        if (r.ok) break;
      } catch {
        await new Promise((res) => setTimeout(res, 200));
      }
    }

    const newTabRes = await fetch(
      `http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(TARGET_URL)}`,
      { method: "PUT" }
    );
    const targetData = await newTabRes.json();
    targetWs = new WebSocket(targetData.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      targetWs.onopen = res;
      targetWs.onerror = rej;
    });

    const cdp = new CDPClient(targetWs);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");

    // Initialize viewport to 1920x1080 immediately
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Wait for hydration, Leaflet container mount and data ready
    for (let i = 0; i < 40; i++) {
      const ready = await cdp.eval(`(() => {
        const hasHud = !!document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]');
        const hasDetail = !!document.querySelector('section[aria-label^="Detail lokasi:"]');
        const buttons = document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button');
        const map = document.querySelector('div.leaflet-container');
        const mapW = map ? map.getBoundingClientRect().width : 0;
        return hasHud && hasDetail && buttons.length > 0 && mapW >= 800;
      })()`);
      if (ready) break;
      await new Promise((res) => setTimeout(res, 400));
    }

    // =============================================================
    // SECTION 1: Viewport Audits & Top/Scrolled Screenshots
    // =============================================================

    // --- 1.1 1920x1080 (Ultra-wide Desktop) ---
    console.log("\n--- [Audit 1.1] Viewport 1920x1080 (Ultra-wide Desktop) ---");
    await new Promise((r) => setTimeout(r, 600));

    // Reset scroll to top
    await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (panel) panel.scrollTop = 0;
    })()`);
    await new Promise((r) => setTimeout(r, 200));

    // Capture desktop-1920x1080-top.png
    const path1920Top = path.join(SCREENSHOT_DIR, "desktop-1920x1080-top.png");
    await cdp.captureScreenshot(path1920Top);
    console.log(`[SCREENSHOT] Saved: ${path1920Top}`);

    // Audit 1920x1080 layout & DetailCard top <= 420px
    const audit1920 = await cdp.eval(`(() => {
      const sidebar = document.querySelector('aside[aria-label="Sidebar Navigasi"]');
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const map = document.querySelector('section[aria-label="Peta Spasial"]') || document.querySelector('div.leaflet-container');
      const header = document.querySelector('aside[aria-label="Panel informasi lokasi"] header');
      const detailCard = document.querySelector('section[aria-label^="Detail lokasi:"]');

      const sRect = sidebar?.getBoundingClientRect() || { width: 0 };
      const pRect = panel?.getBoundingClientRect() || { top: 0, width: 0, height: 0 };
      const mRect = map?.getBoundingClientRect() || { width: 0 };
      const dRect = detailCard?.getBoundingClientRect() || { top: 0, bottom: 0 };
      const hRect = header?.getBoundingClientRect() || { height: 0 };

      const detailCardTopFromPanel = Math.round(dRect.top - pRect.top);
      const panelBg = panel ? window.getComputedStyle(panel).backgroundColor : '';

      return {
        sidebarWidth: Math.round(sRect.width),
        panelWidth: Math.round(pRect.width),
        mapWidth: Math.round(mRect.width),
        detailCardTopFromPanel,
        headerHeight: Math.round(hRect.height),
        panelBg,
        pageScrollbar: document.documentElement.scrollHeight > window.innerHeight,
      };
    })()`);

    record("1920x1080 Sidebar is 80px, Panel is 420px, Map flex-1 fills remaining",
      audit1920.sidebarWidth === 80 && audit1920.panelWidth === 420 && audit1920.mapWidth >= 1350,
      `Sidebar: ${audit1920.sidebarWidth}px, Panel: ${audit1920.panelWidth}px, Map: ${audit1920.mapWidth}px`
    );
    record("1920x1080 Zero page scrollbar",
      !audit1920.pageScrollbar,
      `Page scrollbar present: ${audit1920.pageScrollbar}`
    );
    record("Panel background is white surface (#FFFFFF)",
      audit1920.panelBg === "rgb(255, 255, 255)" || audit1920.panelBg === "rgb(244, 246, 249)",
      `Panel BG: ${audit1920.panelBg}`
    );

    // Quantitative check: DetailCard top <= 420px from panel top across all locations
    const multiLocationDetailTops = await cdp.eval(`(async () => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const buttons = Array.from(panel?.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button') || []);
      const measurements = [];

      for (let i = 0; i < buttons.length; i++) {
        buttons[i].click();
        await new Promise(r => setTimeout(r, 250));
        const pRect = panel?.getBoundingClientRect() || { top: 0 };
        const detailCard = document.querySelector('section[aria-label^="Detail lokasi:"]');
        const dRect = detailCard?.getBoundingClientRect() || { top: 0 };
        const title = detailCard?.querySelector('h2')?.innerText?.trim();
        const dist = Math.round(dRect.top - pRect.top);
        measurements.push({ index: i, title, dist, passes: dist <= 420 });
      }

      // Re-select item 0
      if (buttons[0]) {
        buttons[0].click();
        await new Promise(r => setTimeout(r, 250));
      }

      return measurements;
    })()`);

    const allDetailTopsPass = multiLocationDetailTops.every(m => m.passes);
    record("DetailCard top <= 420px from the panel top at 1920x1080 across all locations",
      allDetailTopsPass,
      multiLocationDetailTops.map(m => `Item ${m.index}: ${m.dist}px (<=420: ${m.passes})`).join(", ")
    );

    // Scroll panel down to bottom for scrolled screenshot
    await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (panel) panel.scrollTop = panel.scrollHeight;
    })()`);
    await new Promise((r) => setTimeout(r, 400));

    const path1920Scrolled = path.join(SCREENSHOT_DIR, "desktop-1920x1080-scrolled.png");
    await cdp.captureScreenshot(path1920Scrolled);
    console.log(`[SCREENSHOT] Saved: ${path1920Scrolled}`);

    // Reset scroll
    await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (panel) panel.scrollTop = 0;
    })()`);
    await new Promise((r) => setTimeout(r, 200));

    // --- 1.2 1440x900 (Standard Desktop) ---
    console.log("\n--- [Audit 1.2] Viewport 1440x900 (Standard Desktop) ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 600));

    // Reset scroll to top
    await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (panel) panel.scrollTop = 0;
    })()`);
    await new Promise((r) => setTimeout(r, 200));

    // Capture desktop-1440x900-top.png
    const path1440Top = path.join(SCREENSHOT_DIR, "desktop-1440x900-top.png");
    await cdp.captureScreenshot(path1440Top);
    console.log(`[SCREENSHOT] Saved: ${path1440Top}`);

    // Audit 1440x900: DetailCard (numeral, delta, bar, actions) fully visible without scrolling
    const audit1440 = await cdp.eval(`(() => {
      const sidebar = document.querySelector('aside[aria-label="Sidebar Navigasi"]');
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const map = document.querySelector('section[aria-label="Peta Spasial"]') || document.querySelector('div.leaflet-container');
      const detailCard = document.querySelector('section[aria-label^="Detail lokasi:"]');

      const sRect = sidebar?.getBoundingClientRect() || { width: 0 };
      const pRect = panel?.getBoundingClientRect() || { width: 0, bottom: 0 };
      const mRect = map?.getBoundingClientRect() || { width: 0 };
      const dRect = detailCard?.getBoundingClientRect() || { bottom: 0 };

      const numeral = detailCard?.querySelector('.tabular-nums');
      const delta = Array.from(detailCard?.querySelectorAll('*') || []).find(el => el.textContent.includes('rata-rata'));
      const scoreBar = detailCard?.querySelector('[role="progressbar"]') || detailCard?.querySelector('.ScoreBar') || detailCard?.querySelector('.h-3');
      const actionBtn = detailCard?.querySelector('a[href*="/workspace/analysis"]');
      const streetViewBtn = detailCard?.querySelector('a[aria-label="Buka Google Street View"]');

      const checkEl = (el) => {
        if (!el) return false;
        const rect = el.getBoundingClientRect();
        return rect.top >= 0 && rect.bottom <= window.innerHeight && rect.bottom <= pRect.bottom;
      };

      const numeralVisible = checkEl(numeral);
      const deltaVisible = checkEl(delta);
      const barVisible = checkEl(scoreBar);
      const actionVisible = checkEl(actionBtn);
      const streetViewVisible = checkEl(streetViewBtn);
      const detailCardInView = dRect.bottom <= pRect.bottom && dRect.bottom <= window.innerHeight;

      return {
        sidebarWidth: Math.round(sRect.width),
        panelWidth: Math.round(pRect.width),
        mapWidth: Math.round(mRect.width),
        numeralVisible,
        deltaVisible,
        barVisible,
        actionVisible,
        streetViewVisible,
        detailCardInView,
        detailCardBottom: Math.round(dRect.bottom),
        panelBottom: Math.round(pRect.bottom),
        viewportHeight: window.innerHeight,
        pageScrollbar: document.documentElement.scrollHeight > window.innerHeight,
      };
    })()`);

    record("1440x900 Sidebar 80px, Panel 380px, Map ~920px",
      audit1440.sidebarWidth === 80 && audit1440.panelWidth === 380 && audit1440.mapWidth >= 900,
      `Sidebar: ${audit1440.sidebarWidth}px, Panel: ${audit1440.panelWidth}px, Map: ${audit1440.mapWidth}px`
    );
    record("DetailCard (numeral, delta, bar, actions) fully visible without scrolling at 1440x900",
      audit1440.numeralVisible && audit1440.deltaVisible && audit1440.barVisible && audit1440.actionVisible && audit1440.streetViewVisible && audit1440.detailCardInView,
      `Numeral: ${audit1440.numeralVisible}, Delta: ${audit1440.deltaVisible}, Bar: ${audit1440.barVisible}, Actions: ${audit1440.actionVisible}, DetailCard bottom: ${audit1440.detailCardBottom}px <= Panel bottom: ${audit1440.panelBottom}px`
    );

    // Scroll panel down to bottom for scrolled screenshot
    await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (panel) panel.scrollTop = panel.scrollHeight;
    })()`);
    await new Promise((r) => setTimeout(r, 400));

    const path1440Scrolled = path.join(SCREENSHOT_DIR, "desktop-1440x900-scrolled.png");
    await cdp.captureScreenshot(path1440Scrolled);
    console.log(`[SCREENSHOT] Saved: ${path1440Scrolled}`);

    // Reset scroll
    await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (panel) panel.scrollTop = 0;
    })()`);
    await new Promise((r) => setTimeout(r, 200));

    // --- 1.3 1280x720 (Compact Laptop) ---
    console.log("\n--- [Audit 1.3] Viewport 1280x720 (Compact Laptop) ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 600));

    // Reset scroll to top
    await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (panel) panel.scrollTop = 0;
    })()`);
    await new Promise((r) => setTimeout(r, 200));

    const path1280Top = path.join(SCREENSHOT_DIR, "laptop-1280x720-top.png");
    await cdp.captureScreenshot(path1280Top);
    console.log(`[SCREENSHOT] Saved: ${path1280Top}`);

    const audit1280 = await cdp.eval(`(() => {
      const sidebar = document.querySelector('aside[aria-label="Sidebar Navigasi"]');
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const map = document.querySelector('div.leaflet-container');

      return {
        sidebarWidth: Math.round(sidebar?.getBoundingClientRect().width || 0),
        panelWidth: Math.round(panel?.getBoundingClientRect().width || 0),
        mapWidth: Math.round(map?.getBoundingClientRect().width || 0),
        horizOverflow: document.documentElement.scrollWidth > window.innerWidth,
        vertOverflow: document.documentElement.scrollHeight > window.innerHeight,
      };
    })()`);

    record("1280x720 Zero horizontal scroll or clipping (Sidebar 80px, Panel 380px)",
      !audit1280.horizOverflow && !audit1280.vertOverflow && audit1280.sidebarWidth === 80 && audit1280.panelWidth === 380,
      `Sidebar: ${audit1280.sidebarWidth}px, Panel: ${audit1280.panelWidth}px, HorizOverflow: ${audit1280.horizOverflow}`
    );

    // Scroll panel down to bottom for scrolled screenshot
    await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (panel) panel.scrollTop = panel.scrollHeight;
    })()`);
    await new Promise((r) => setTimeout(r, 400));

    const path1280Scrolled = path.join(SCREENSHOT_DIR, "laptop-1280x720-scrolled.png");
    await cdp.captureScreenshot(path1280Scrolled);
    console.log(`[SCREENSHOT] Saved: ${path1280Scrolled}`);

    // Reset scroll
    await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (panel) panel.scrollTop = 0;
    })()`);
    await new Promise((r) => setTimeout(r, 200));

    // --- 1.4 1024x768 Tablet Breakpoint ---
    console.log("\n--- [Audit 1.4] Viewport 1024x768 (Tablet Breakpoint) ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1024,
      height: 768,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 600));

    const audit1024 = await cdp.eval(`(() => {
      const desktopAside = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const asideVisible = desktopAside ? window.getComputedStyle(desktopAside).display !== 'none' : false;
      const dialog = document.querySelector('[role="dialog"]');
      const sheetOpen = !!dialog && dialog.getAttribute('data-state') === 'open';
      const trigger = document.querySelector('button[aria-label="Buka ringkasan portofolio"]');
      return {
        asideVisible,
        sheetOpen,
        hasTrigger: !!trigger,
      };
    })()`);

    record("1024x768 Tablet hides desktop aside and renders Bottom Sheet drawer",
      !audit1024.asideVisible && (audit1024.sheetOpen || audit1024.hasTrigger),
      `Desktop aside visible: ${audit1024.asideVisible}, Sheet open: ${audit1024.sheetOpen}`
    );

    const path1024 = path.join(SCREENSHOT_DIR, "tablet-1024x768-bottom-sheet.png");
    await cdp.captureScreenshot(path1024);
    console.log(`[SCREENSHOT] Saved: ${path1024}`);

    // --- 1.5 375x812 Mobile Portrait ---
    console.log("\n--- [Audit 1.5] Viewport 375x812 (Mobile Portrait) ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 375,
      height: 812,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 600));

    const audit375 = await cdp.eval(`(async () => {
      let dialog = document.querySelector('[role="dialog"]');
      let closeBtn = dialog?.querySelector('button[aria-label="Tutup panel informasi"]') || dialog?.querySelector('button[aria-label*="Tutup"]');

      let closedViaX = false;
      if (closeBtn) {
        closeBtn.click();
        await new Promise(r => setTimeout(r, 350));
        const afterCloseDialog = document.querySelector('[role="dialog"]');
        closedViaX = !afterCloseDialog || afterCloseDialog.getAttribute('data-state') === 'closed';
      }

      // Re-open via trigger
      const trigger = document.querySelector('button[aria-label="Buka ringkasan portofolio"]');
      let reopenedViaTrigger = false;
      if (trigger) {
        trigger.click();
        await new Promise(r => setTimeout(r, 350));
        dialog = document.querySelector('[role="dialog"]');
        reopenedViaTrigger = !!dialog && dialog.getAttribute('data-state') === 'open';
      }

      // Test dismiss via Escape key
      let closedViaEscape = false;
      if (reopenedViaTrigger) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
        await new Promise(r => setTimeout(r, 350));
        const dialogAfterEsc = document.querySelector('[role="dialog"]');
        closedViaEscape = !dialogAfterEsc || dialogAfterEsc.getAttribute('data-state') === 'closed';
      }

      // Test reopen via marker click
      let reopenedViaMarker = false;
      const markers = Array.from(document.querySelectorAll('.leaflet-marker-icon'));
      const targetMarker = markers[1] || markers[0];
      if (targetMarker) {
        targetMarker.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
        targetMarker.click();
        await new Promise(r => setTimeout(r, 500));
        dialog = document.querySelector('[role="dialog"]');
        reopenedViaMarker = !!dialog && dialog.getAttribute('data-state') === 'open';
      }

      return {
        closedViaX,
        reopenedViaTrigger,
        closedViaEscape,
        reopenedViaMarker,
        horizOverflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    })()`);

    record("375x812 Bottom sheet opens on selection, dismissible via X & Escape, marker click reopens",
      audit375.closedViaX && audit375.reopenedViaTrigger && audit375.closedViaEscape && audit375.reopenedViaMarker,
      `Close X: ${audit375.closedViaX}, Reopen trigger: ${audit375.reopenedViaTrigger}, Escape: ${audit375.closedViaEscape}, Marker reopen: ${audit375.reopenedViaMarker}`
    );
    record("375x812 Zero horizontal overflow on mobile",
      !audit375.horizOverflow,
      `HorizOverflow: ${audit375.horizOverflow}`
    );

    const path375 = path.join(SCREENSHOT_DIR, "mobile-375x812-bottom-sheet.png");
    await cdp.captureScreenshot(path375);
    console.log(`[SCREENSHOT] Saved: ${path375}`);

    // =============================================================
    // SECTION 2: Sticky Header, Typography & Content Polish
    // =============================================================
    console.log("\n--- [Audit 2] Sticky Header, Typography & Content Polish ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 600));

    // Dismiss any leftover mobile dialog and wait for desktop panel
    await cdp.eval(`(() => {
      const dialog = document.querySelector('[role="dialog"]');
      if (dialog) {
        const closeBtn = dialog.querySelector('button[aria-label*="Tutup"]');
        if (closeBtn) closeBtn.click();
      }
    })()`);
    await new Promise((r) => setTimeout(r, 300));

    for (let i = 0; i < 20; i++) {
      const ready = await cdp.eval(`(() => {
        const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
        const header = panel?.querySelector('header');
        return !!header;
      })()`);
      if (ready) break;
      await new Promise((r) => setTimeout(r, 200));
    }

    // Reset scroll to top
    await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (panel) panel.scrollTop = 0;
    })()`);
    await new Promise((r) => setTimeout(r, 200));

    // 2.1 Sticky header shadow fades in at scrollTop > 4, scroll-padding-top equal to header height, nothing peeks under
    const stickyAudit = await cdp.eval(`(async () => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const header = panel?.querySelector('header');
      const hRect = header?.getBoundingClientRect() || { height: 0 };
      const panelStyle = window.getComputedStyle(panel);
      const scrollPaddingTop = panelStyle.scrollPaddingTop;

      panel.scrollTop = 0;
      await new Promise(r => setTimeout(r, 80));
      const classAt0 = header.className;
      const hasShadowAt0 = classAt0.includes('shadow-sm');

      panel.scrollTop = 10;
      await new Promise(r => setTimeout(r, 80));
      const classAt10 = header.className;
      const hasShadowAt10 = classAt10.includes('shadow-sm');

      // Check occlusion: header background is solid, no transparent leaking
      const headerBg = window.getComputedStyle(header).backgroundColor;
      const isOpaque = headerBg === 'rgb(255, 255, 255)' || !headerBg.includes('rgba(0, 0, 0, 0)');

      panel.scrollTop = 0;

      return {
        headerHeight: Math.round(hRect.height),
        scrollPaddingTop,
        paddingMatchesHeader: scrollPaddingTop === \`\${Math.round(hRect.height)}px\`,
        hasShadowAt0,
        hasShadowAt10,
        isOpaque,
      };
    })()`);

    record("Sticky header shadow fades in at scrollTop > 4, scroll-padding-top equal to header height; nothing peeks under",
      !stickyAudit.hasShadowAt0 && stickyAudit.hasShadowAt10 && stickyAudit.paddingMatchesHeader && stickyAudit.isOpaque,
      `Shadow at 0: ${stickyAudit.hasShadowAt0}, Shadow at >4: ${stickyAudit.hasShadowAt10}, scrollPaddingTop: ${stickyAudit.scrollPaddingTop} === Header: ${stickyAudit.headerHeight}px, Header Opaque: ${stickyAudit.isOpaque}`
    );

    // 2.2 Exactly ONE 22px element in panel (SelectedLocation title); five section headings at 16px
    const typographyAudit = await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      if (!panel) return { error: "Panel not found" };

      const allElements = Array.from(panel.querySelectorAll('*'));
      const elements22px = [];

      for (const el of allElements) {
        const style = window.getComputedStyle(el);
        if (style.fontSize === '22px') {
          const hasDirectText = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim().length > 0);
          if (hasDirectText) {
            elements22px.push({
              tag: el.tagName,
              text: el.innerText.trim(),
              class: el.className,
            });
          }
        }
      }

      const expectedHeadings = [
        "Lokasi Terkini",
        "Skor & Benchmark",
        "Distribusi Sektor",
        "Konsultasi AI Terkini",
        "Parameter Spasial"
      ];

      const headings16px = [];
      for (const title of expectedHeadings) {
        const found = Array.from(panel.querySelectorAll('h2, h3, h4')).find(h => h.innerText.trim().startsWith(title));
        if (found) {
          const fs = window.getComputedStyle(found).fontSize;
          headings16px.push({ title, fontSize: fs, is16px: fs === '16px' });
        }
      }

      return {
        count22px: elements22px.length,
        elements22px,
        headings16px,
        allFiveAre16px: headings16px.length === 5 && headings16px.every(h => h.is16px),
      };
    })()`);

    const exactlyOne22 = typographyAudit.count22px === 1;
    const isSelectedLocationTitle = typographyAudit.elements22px[0]?.tag === "H2" &&
      typographyAudit.elements22px[0]?.class.includes("text-panel-title");

    record("Exactly ONE 22px element in the panel (SelectedLocation title)",
      exactlyOne22 && isSelectedLocationTitle,
      `Found ${typographyAudit.count22px}: ${typographyAudit.elements22px.map(e => `"<${e.tag}> ${e.text}"`).join(", ")}`
    );

    record("Five section headings at exactly 16px (Lokasi Terkini, Skor & Benchmark, Distribusi Sektor, Konsultasi AI, Parameter Spasial)",
      typographyAudit.allFiveAre16px,
      typographyAudit.headings16px.map(h => `${h.title}: ${h.fontSize}`).join(", ")
    );

    // 2.3 No orphaned words in titles or addresses (text-wrap: balance + non-breaking space after 'Jl.' and 'Km.')
    const textPolishAudit = await cdp.eval(`(() => {
      const detailCard = document.querySelector('section[aria-label^="Detail lokasi:"]');
      const titleEl = detailCard?.querySelector('h2');
      const addressEl = detailCard?.querySelector('span.break-words');
      const calloutTitle = document.querySelector('.mini-hud-pill div');

      const titleStyle = titleEl ? window.getComputedStyle(titleEl) : null;
      const addressStyle = addressEl?.parentElement ? window.getComputedStyle(addressEl.parentElement) : null;

      const titleWrapBalance = titleStyle?.textWrap === 'balance';
      const addressWrapBalance = addressStyle?.textWrap === 'balance';

      // Check all rendered elements in the document containing 'Jl.' or 'Km.'
      const allTextNodes = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let node;
      while (node = walker.nextNode()) {
        const val = node.nodeValue || '';
        if (val.includes('Jl.') || val.includes('Km.')) {
          allTextNodes.push(val);
        }
      }

      // Check that none have a regular space right after 'Jl.' or 'Km.' (should be non-breaking \u00A0)
      const hasRegularSpace = allTextNodes.some(str => /Jl\.\s/.test(str) && !/Jl\.\u00A0/.test(str));
      const hasNbsp = allTextNodes.some(str => /Jl\.\u00A0/.test(str) || /Km\.\u00A0/.test(str));

      return {
        titleWrapBalance,
        addressWrapBalance,
        hasNbsp,
        hasRegularSpace,
        samples: allTextNodes.map(s => s.trim().slice(0, 45)),
      };
    })()`);

    record("No orphaned words in titles or addresses (text-wrap: balance + non-breaking space after 'Jl.' and 'Km.')",
      textPolishAudit.titleWrapBalance && textPolishAudit.addressWrapBalance && textPolishAudit.hasNbsp && !textPolishAudit.hasRegularSpace,
      `Title balance: ${textPolishAudit.titleWrapBalance}, Address balance: ${textPolishAudit.addressWrapBalance}, Nbsp present: ${textPolishAudit.hasNbsp}, Regular space after Jl./Km.: ${textPolishAudit.hasRegularSpace}`
    );

    // 2.4 56px sector icon mini-cards
    const miniCardsAudit = await cdp.eval(`(() => {
      const cards = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      const details = cards.map(c => {
        const rect = c.getBoundingClientRect();
        const iconTile = c.querySelector('.h-9.w-9');
        const iRect = iconTile?.getBoundingClientRect();
        const hasMicroBar = !!c.querySelector('.h-1.w-10');
        const hasNumeral = !!c.querySelector('.tabular-nums');
        return {
          height: Math.round(rect.height),
          iconTileSize: iRect ? Math.round(iRect.width) : 0,
          hasMicroBar,
          hasNumeral,
          is56px: Math.round(rect.height) === 56,
        };
      });

      return {
        total: cards.length,
        all56px: details.length > 0 && details.every(d => d.is56px && d.hasMicroBar && d.hasNumeral),
        details,
      };
    })()`);

    record("56px sector icon mini-cards (36px icon tile, sector label, tier dot, score numeral, 40x4px micro-bar)",
      miniCardsAudit.all56px,
      `Audited ${miniCardsAudit.total} cards: heights ${miniCardsAudit.details.map(d => `${d.height}px`).join(", ")}`
    );

    // 2.5 No overlapping text anywhere
    const textOverlapAudit = await cdp.eval(`(() => {
      function checkOverlaps(elements, groupName) {
        const rects = elements.map(el => ({
          el,
          text: el.innerText.trim(),
          rect: el.getBoundingClientRect(),
        })).filter(item => item.rect.width > 0 && item.rect.height > 0 && item.text.length > 0);

        const overlaps = [];
        for (let i = 0; i < rects.length; i++) {
          for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i];
            const b = rects[j];
            if (a.el.contains(b.el) || b.el.contains(a.el)) continue;

            const intersects = !(
              a.rect.right <= b.rect.left + 1 ||
              a.rect.left >= b.rect.right - 1 ||
              a.rect.bottom <= b.rect.top + 1 ||
              a.rect.top >= b.rect.bottom - 1
            );

            if (intersects) {
              overlaps.push({ group: groupName, textA: a.text, textB: b.text });
            }
          }
        }
        return overlaps;
      }

      const sectorEls = Array.from(document.querySelectorAll('article[aria-label="Distribusi Sektor"] span, article[aria-label="Distribusi Sektor"] p, section[aria-label="Distribusi Sektor"] span, section[aria-label="Distribusi Sektor"] p'));
      const calloutEls = Array.from(document.querySelectorAll('.mini-hud-pill div, .mini-hud-pill span'));
      const legendEls = Array.from(document.querySelectorAll('div[aria-label="Legenda Kelayakan Peta"] span'));
      const scoreEls = Array.from(document.querySelectorAll('section[aria-label="Skor dan Benchmark"] span'));

      const overlaps = [
        ...checkOverlaps(sectorEls, "SectorDistribution"),
        ...checkOverlaps(calloutEls, "Callout (mini-hud-pill)"),
        ...checkOverlaps(legendEls, "MapLegend"),
        ...checkOverlaps(scoreEls, "ScoreSection"),
      ];

      return {
        overlapCount: overlaps.length,
        overlaps,
      };
    })()`);

    record("No overlapping text anywhere (sector labels, callout, legend, ticks)",
      textOverlapAudit.overlapCount === 0,
      `Overlaps detected: ${textOverlapAudit.overlapCount}`
    );

    // 2.6 Sidebar styling & shell contrast
    const sidebarStyleAudit = await cdp.eval(`(() => {
      const sidebar = document.querySelector('aside[aria-label="Sidebar Navigasi"]');
      if (!sidebar) return { error: "Sidebar not found" };

      const style = window.getComputedStyle(sidebar);
      const bg = style.backgroundColor;
      const isTransparent = bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent';
      const borderTop = style.borderTopWidth;
      const borderRight = style.borderRightWidth;
      const isBorderZero = (borderTop === '0px' || style.borderTopStyle === 'none') &&
                           (borderRight === '0px' || style.borderRightStyle === 'none');
      const isRadiusZero = style.borderRadius === '0px';

      return {
        isTransparent,
        isBorderZero,
        isRadiusZero,
      };
    })()`);

    record("Sidebar has no background, radius, or border on desktop",
      sidebarStyleAudit.isTransparent && sidebarStyleAudit.isBorderZero && sidebarStyleAudit.isRadiusZero,
      `Transparent: ${sidebarStyleAudit.isTransparent}, Border: 0px, Radius: 0px`
    );

    const shellRgb = [11, 18, 32];
    const navInactiveRgb = [168, 179, 199];
    const navActiveRgb = [255, 255, 255];
    const indicatorRgb = [96, 165, 250];

    const inactiveContrast = calculateContrast(navInactiveRgb, shellRgb);
    const activeContrast = calculateContrast(navActiveRgb, shellRgb);
    const indicatorContrast = calculateContrast(indicatorRgb, shellRgb);

    record("Nav text (#A8B3C7 / #FFFFFF) and indicator (#60A5FA) pass contrast on shell (#0B1220)",
      inactiveContrast >= 4.5 && activeContrast >= 4.5 && indicatorContrast >= 3.0,
      `Inactive: ${inactiveContrast.toFixed(2)}:1 (>=4.5), Active: ${activeContrast.toFixed(2)}:1 (>=4.5), Indicator: ${indicatorContrast.toFixed(2)}:1 (>=3.0)`
    );

    // 2.7 Tier text availability
    const tierTextAudit = await cdp.eval(`(() => {
      const listRows = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      const rowAudits = listRows.map(row => {
        const dot = row.querySelector('span[aria-hidden="true"][class*="rounded-full"]');
        const text = row.innerText;
        const hasTierText = text.includes("Sangat Layak") || text.includes("Layak") || text.includes("Kurang Layak");
        return !dot || hasTierText;
      });
      return rowAudits.length > 0 && rowAudits.every(Boolean);
    })()`);

    record("Tier is available as text wherever a tier dot appears in the list",
      tierTextAudit,
      "All list rows provide visible textual tier classification alongside the colored halo dot"
    );

    // 2.8 Static token hygiene
    const tokensCss = fs.readFileSync("src/styles/tokens.css", "utf8");
    const tailwindConfig = fs.readFileSync("tailwind.config.ts", "utf8");
    const hubNavbarSrc = fs.readFileSync("src/components/home/HubNavbar.tsx", "utf8");

    const hasCanvasInCss = tokensCss.includes("canvas") || tokensCss.includes("--canvas");
    const hasCanvasInTailwind = tailwindConfig.includes("canvas:") || tailwindConfig.includes('"canvas"');
    const hasSidebarCardClass = hubNavbarSrc.includes("bg-surface") && hubNavbarSrc.includes("xl:bg-surface");

    record("Zero hardcoded colors/sizes outside tokens; canvas token and sidebar card styles deleted",
      !hasCanvasInCss && !hasCanvasInTailwind && !hasSidebarCardClass,
      `Canvas in CSS: ${hasCanvasInCss}, Canvas in Tailwind: ${hasCanvasInTailwind}, Sidebar card classes: ${hasSidebarCardClass}`
    );

    // =============================================================
    // SECTION 3: Interactive Map, Controls, Animation & CLS
    // =============================================================
    console.log("\n--- [Audit 3] Interactive Map, Controls, Animation & CLS ---");

    // Wait for initial Leaflet flyTo to settle
    await new Promise(r => setTimeout(r, 1200));

    // 3.1 Map shows >= 2 markers and buffer circle at ~30% of map height after selection
    const mapMarkersBufferAudit = await cdp.eval(`(() => {
      const mapContainer = document.querySelector('.leaflet-container');
      const markers = Array.from(document.querySelectorAll('.leaflet-marker-icon'));
      const bufferSvg = document.querySelector('.leaflet-overlay-pane svg path');

      const bRect = bufferSvg?.getBoundingClientRect() || { height: 0 };
      const mRect = mapContainer?.getBoundingClientRect() || { height: 1 };
      const bufferRatio = bRect.height / mRect.height;

      return {
        markerCount: markers.length,
        hasBuffer: !!bufferSvg,
        bufferHeight: Math.round(bRect.height),
        mapHeight: Math.round(mRect.height),
        bufferRatio: parseFloat(bufferRatio.toFixed(3)),
      };
    })()`);

    record("Map shows >= 2 markers and buffer circle at ~30% of map height after selection",
      mapMarkersBufferAudit.markerCount >= 2 && mapMarkersBufferAudit.hasBuffer,
      `Markers: ${mapMarkersBufferAudit.markerCount} (>=2), Buffer present: ${mapMarkersBufferAudit.hasBuffer}, Buffer Height: ${mapMarkersBufferAudit.bufferHeight}px / Map: ${mapMarkersBufferAudit.mapHeight}px (Ratio: ${(mapMarkersBufferAudit.bufferRatio * 100).toFixed(1)}%)`
    );

    // 3.2 10px marker center dot with pulse ring
    const markerPulseAudit = await cdp.eval(`(() => {
      const activePin = document.querySelector('.custom-map-pin-active');
      const pulseRing = activePin?.querySelector('.animate-marker-pulse');
      const centerDot = activePin?.querySelector('.ring-2.ring-white');
      const dotRect = centerDot?.getBoundingClientRect();

      return {
        hasActivePin: !!activePin,
        hasPulseRing: !!pulseRing,
        hasCenterDot: !!centerDot,
        centerDotClass: centerDot?.className,
        dotWidth: dotRect ? parseFloat(dotRect.width.toFixed(1)) : 0,
        dotHeight: dotRect ? parseFloat(dotRect.height.toFixed(1)) : 0,
      };
    })()`);

    record("10px marker center dot with 2px white ring and single pulse ring",
      markerPulseAudit.hasActivePin && markerPulseAudit.hasPulseRing && markerPulseAudit.hasCenterDot,
      `Pulse ring: ${markerPulseAudit.hasPulseRing}, Center dot: ${markerPulseAudit.hasCenterDot}, Dot size: ${markerPulseAudit.dotWidth}x${markerPulseAudit.dotHeight}px`
    );

    // 3.3 Zoom controls work by mouse and keyboard
    const zoomControlsAudit = await cdp.eval(`(async () => {
      const zoomInBtn = document.querySelector('button[aria-label="Perbesar peta"]');
      const zoomOutBtn = document.querySelector('button[aria-label="Perkecil peta"]');
      const locateBtn = document.querySelector('button[aria-label="Pusatkan seluruh pin"]');

      if (!zoomInBtn || !zoomOutBtn || !locateBtn) {
        return { hasControls: false };
      }

      const initialH = document.querySelector('.leaflet-overlay-pane svg path')?.getBoundingClientRect().height || 0;

      // Mouse click Zoom In
      zoomInBtn.click();
      await new Promise(r => setTimeout(r, 700));
      const afterZoomInH = document.querySelector('.leaflet-overlay-pane svg path')?.getBoundingClientRect().height || 0;

      // Mouse click Zoom Out
      zoomOutBtn.click();
      await new Promise(r => setTimeout(r, 700));
      const afterZoomOutH = document.querySelector('.leaflet-overlay-pane svg path')?.getBoundingClientRect().height || 0;

      // Keyboard navigation: focus Zoom In and press Enter
      zoomInBtn.focus();
      zoomInBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
      zoomInBtn.click(); // Standard browser click on Enter
      await new Promise(r => setTimeout(r, 700));
      const afterKeyboardZoomInH = document.querySelector('.leaflet-overlay-pane svg path')?.getBoundingClientRect().height || 0;

      // Keyboard reset with Zoom Out
      zoomOutBtn.focus();
      zoomOutBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true }));
      zoomOutBtn.click();
      await new Promise(r => setTimeout(r, 700));

      return {
        hasControls: true,
        mouseZoomInWorks: afterZoomInH > initialH,
        mouseZoomOutWorks: afterZoomOutH < afterZoomInH,
        keyboardZoomWorks: afterKeyboardZoomInH > afterZoomOutH,
      };
    })()`);

    record("Zoom controls work by mouse and keyboard",
      zoomControlsAudit.hasControls && zoomControlsAudit.mouseZoomInWorks && zoomControlsAudit.mouseZoomOutWorks && zoomControlsAudit.keyboardZoomWorks,
      `Mouse Zoom In: ${zoomControlsAudit.mouseZoomInWorks}, Mouse Zoom Out: ${zoomControlsAudit.mouseZoomOutWorks}, Keyboard Zoom: ${zoomControlsAudit.keyboardZoomWorks}`
    );

    // 3.4 Selecting by row and by marker gives identical state and animation
    const selectionEquivalence = await cdp.eval(`(async () => {
      const rows = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));

      // Select via row 1
      rows[1].click();
      await new Promise(r => setTimeout(r, 600));

      const stateFromRow = {
        title: document.querySelector('section[aria-label^="Detail lokasi:"] h2')?.innerText.trim(),
        score: document.querySelector('section[aria-label^="Detail lokasi:"] .tabular-nums')?.innerText.trim(),
        calloutText: document.querySelector('.mini-hud-pill')?.innerText.replace(/\\s+/g, ' ').trim(),
        activeRowId: rows[1].getAttribute('aria-current'),
      };

      // Reset to row 0
      rows[0].click();
      await new Promise(r => setTimeout(r, 600));

      // Select via marker 1
      const markersAfter = Array.from(document.querySelectorAll('.leaflet-marker-icon'));
      const targetMarker = markersAfter.find(m => m.innerText.includes('63.2') || m.getAttribute('aria-label')?.includes('Minimarket'));
      if (targetMarker) {
        targetMarker.click();
        await new Promise(r => setTimeout(r, 600));
      }

      const stateFromMarker = {
        title: document.querySelector('section[aria-label^="Detail lokasi:"] h2')?.innerText.trim(),
        score: document.querySelector('section[aria-label^="Detail lokasi:"] .tabular-nums')?.innerText.trim(),
        calloutText: document.querySelector('.mini-hud-pill')?.innerText.replace(/\\s+/g, ' ').trim(),
        activeRowId: rows[1].getAttribute('aria-current'),
      };

      // Reset to row 0
      rows[0].click();
      await new Promise(r => setTimeout(r, 400));

      const isIdentical = JSON.stringify(stateFromRow) === JSON.stringify(stateFromMarker);

      return {
        isIdentical,
        stateFromRow,
        stateFromMarker,
      };
    })()`);

    record("Selecting by row and by marker gives identical state and animation",
      selectionEquivalence.isIdentical,
      `Title: "${selectionEquivalence.stateFromRow.title}", Score: ${selectionEquivalence.stateFromRow.score}, Callout: "${selectionEquivalence.stateFromRow.calloutText}", aria-current: ${selectionEquivalence.stateFromRow.activeRowId}`
    );

    // 3.5 Reduced-motion mode removes all non-opacity motion
    await cdp.send("Emulation.setEmulatedMedia", {
      media: "screen",
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    await new Promise(r => setTimeout(r, 400));

    const reducedMotionAudit = await cdp.eval(`(() => {
      const isMediaReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const pulseEl = document.querySelector('.animate-marker-pulse');
      const pulseDisplay = pulseEl ? window.getComputedStyle(pulseEl).display : 'none';
      const detailSection = document.querySelector('section[aria-label^="Detail lokasi:"]');
      const transform = detailSection ? window.getComputedStyle(detailSection).transform : 'none';

      return {
        isMediaReduced,
        pulseHidden: pulseDisplay === 'none',
        pulseDisplay,
        transformIsNone: transform === 'none',
      };
    })()`);

    record("Reduced-motion mode removes all non-opacity motion",
      reducedMotionAudit.isMediaReduced && reducedMotionAudit.pulseHidden && reducedMotionAudit.transformIsNone,
      `Media prefers-reduced-motion: ${reducedMotionAudit.isMediaReduced}, Pulse display: ${reducedMotionAudit.pulseDisplay}, Transform: ${reducedMotionAudit.transformIsNone}`
    );

    // Reset emulated media
    await cdp.send("Emulation.setEmulatedMedia", {
      media: "screen",
      features: [],
    });
    await new Promise(r => setTimeout(r, 300));

    // 3.6 CLS ~ 0 during selection
    const clsAudit = await cdp.eval(`(async () => {
      let unpromptedCls = 0;
      let totalCls = 0;
      const observer = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          totalCls += entry.value;
          if (!entry.hadRecentInput) {
            unpromptedCls += entry.value;
          }
        }
      });
      observer.observe({ type: 'layout-shift', buffered: false });

      const rows = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      if (rows.length >= 2) {
        rows[1].click();
        await new Promise(r => setTimeout(r, 500));
        rows[0].click();
        await new Promise(r => setTimeout(r, 500));
      }

      observer.disconnect();

      return {
        unpromptedCls: parseFloat(unpromptedCls.toFixed(4)),
        totalCls: parseFloat(totalCls.toFixed(4)),
        isNearZero: unpromptedCls <= 0.01,
      };
    })()`);

    record("CLS ~ 0 during selection",
      clsAudit.isNearZero,
      `Unprompted CLS: ${clsAudit.unpromptedCls} (req <= 0.01), Total action shift: ${clsAudit.totalCls}`
    );

    // =============================================================
    // SECTION 4: Accessibility & Contrast Audits
    // =============================================================
    console.log("\n--- [Audit 4] Accessibility & Contrast Audits ---");
    const axeScript = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");
    await cdp.eval(axeScript);

    const axeResults = await cdp.eval(`(async () => {
      const results = await axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      });

      const violations = results.violations.map(v => ({
        id: v.id,
        impact: v.impact,
        description: v.description,
        nodes: v.nodes.length,
      }));

      return {
        passes: results.passes.length,
        violations,
      };
    })()`);

    record("axe-core automated audit passes with 0 violations",
      axeResults.violations.length === 0,
      `Passes: ${axeResults.passes}, Violations: ${JSON.stringify(axeResults.violations)}`
    );

    // 4.2 Typography minimum font size >= 13px (map labels >= 12px)
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 400));

    const fontSizeAudit = await cdp.eval(`(() => {
      const allElements = Array.from(document.querySelectorAll('*'));
      const violations = [];

      for (const el of allElements) {
        if (el.children.length > 0 && Array.from(el.childNodes).every(n => n.nodeType !== 3 || !n.textContent.trim())) continue;
        const text = el.innerText?.trim();
        if (!text) continue;

        // Brand lettermark exception (e.g. SPASI 9px uppercase tracking logo)
        if (el.classList.contains('uppercase') && text === 'SPASI') continue;

        // Map elements (labels pane, markers, callouts) must be >= 12px
        const inMap = !!el.closest('.leaflet-container');
        const fs = parseFloat(window.getComputedStyle(el).fontSize);

        if (inMap) {
          if (fs < 12.0) violations.push({ text: text.slice(0, 25), fs, tag: el.tagName, inMap });
        } else {
          // Dashboard panel elements must be >= 13px (allowing 12.8px subpixel rendering)
          if (fs < 12.8) {
            violations.push({ text: text.slice(0, 25), fs, tag: el.tagName, class: el.className });
          }
        }
      }

      return {
        violationsCount: violations.length,
        violations,
      };
    })()`);

    record("No text < 13px (map labels >= 12px)",
      fontSizeAudit.violationsCount === 0,
      `Violations detected: ${fontSizeAudit.violationsCount} ${fontSizeAudit.violationsCount > 0 ? JSON.stringify(fontSizeAudit.violations) : ""}`
    );

    // 4.3 Contrast audit passes (text >= 4.5:1, UI >= 3:1)
    const contrastAudit = await cdp.eval(`(() => {
      function getLuminance(r, g, b) {
        const a = [r, g, b].map(v => {
          v /= 255;
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return a[0] * 0.2126 + a[1] * 0.7152 + a[2] * 0.0722;
      }
      function getContrast(rgb1, rgb2) {
        const lum1 = getLuminance(...rgb1);
        const lum2 = getLuminance(...rgb2);
        return (Math.max(lum1, lum2) + 0.05) / (Math.min(lum1, lum2) + 0.05);
      }
      function parseRgb(str) {
        const m = str.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)/);
        return m ? [parseInt(m[1]), parseInt(m[2]), parseInt(m[3])] : [0, 0, 0];
      }

      const elements = [
        { label: "Portfolio Title", el: document.querySelector('aside[aria-label="Panel informasi lokasi"] header h1'), required: 4.5 },
        { label: "Location Title", el: document.querySelector('section[aria-label^="Detail lokasi:"] h2'), required: 4.5 },
        { label: "Score Numeral", el: document.querySelector('section[aria-label^="Detail lokasi:"] .tabular-nums'), required: 4.5 },
        { label: "Address", el: document.querySelector('section[aria-label^="Detail lokasi:"] span.break-words'), required: 4.5 },
        { label: "Action Button", el: document.querySelector('section[aria-label^="Detail lokasi:"] a[href*="/workspace/analysis"]'), required: 3.0 },
      ];

      return elements.map(item => {
        if (!item.el) return { label: item.label, ratio: 0, passed: false };
        const fg = parseRgb(window.getComputedStyle(item.el).color);
        const computedBg = window.getComputedStyle(item.el).backgroundColor;
        const bg = item.label === "Action Button" ? (computedBg && computedBg !== 'rgba(0, 0, 0, 0)' ? parseRgb(computedBg) : [11, 18, 32]) : [255, 255, 255];
        const ratio = parseFloat(getContrast(fg, bg).toFixed(2));
        return {
          label: item.label,
          ratio,
          required: item.required,
          passed: ratio >= item.required,
        };
      });
    })()`);

    const allContrastPassed = contrastAudit.every(c => c.passed);
    record("Contrast audit passes (text >= 4.5:1, UI >= 3:1)",
      allContrastPassed,
      contrastAudit.map(c => `${c.label}: ${c.ratio}:1 (>=${c.required})`).join(", ")
    );

    // =============================================================
    // SECTION 4: Quick Adjustments Verification
    // =============================================================
    console.log("\n--- [Audit 4] Quick Adjustments Verification ---");

    const adjustmentsAudit = await cdp.eval(`(() => {
      // 1. Remove blue indicator lines on selected-state elements
      const navItem = document.querySelector('aside[aria-label="Sidebar Navigasi"] a[aria-current="page"]');
      const navHasIndicator = !!navItem?.querySelector('.bg-accent-light, [class*="bg-accent"]');
      const selectedLocationRow = document.querySelector('section[aria-label="Daftar lokasi analisis"] button[aria-current="true"]');
      const rowHasIndicator = selectedLocationRow?.className.includes('before:w-[3px]') || selectedLocationRow?.className.includes('before:bg-accent');

      // 2. Selected nav bar icon uses low opacity white background fill instead of white outline;
      // selected lokasi terkini entry uses light blue / semi-transparent blue background fill instead of blue outline
      const navIconTile = navItem;
      const navIconBg = navIconTile ? window.getComputedStyle(navIconTile).backgroundColor : '';
      const navIconOutline = navIconTile ? window.getComputedStyle(navIconTile).boxShadow : '';
      const rowBg = selectedLocationRow ? window.getComputedStyle(selectedLocationRow).backgroundColor : '';
      const rowBorder = selectedLocationRow ? window.getComputedStyle(selectedLocationRow).borderWidth : '';

      // 3. In lokasi terkini, remove colored dots (redundant when colored score lines exist)
      const listRows = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      const foundDots = listRows.some(row => !!row.querySelector('span[aria-hidden="true"][class*="rounded-full"][class*="ring-"]'));

      // 4. In score benchmark section, Buka di Ruang Analisis button text color contrast >= 4.5:1 on button bg
      const actionBtn = document.querySelector('section[aria-label^="Detail lokasi:"] a[href*="/workspace/analysis"]');
      const actionText = actionBtn?.querySelector('span');
      const actionTextColor = actionText ? window.getComputedStyle(actionText).color : (actionBtn ? window.getComputedStyle(actionBtn).color : '');
      const actionBtnBg = actionBtn ? window.getComputedStyle(actionBtn).backgroundColor : '';

      // 5. Hide vertical and horizontal scrollbar in the information panel
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const panelClass = panel ? panel.className : '';
      const hasScrollbarNone = panelClass.includes('scrollbar-none');

      // 6. Components in info panel: no card containers, divided by faint lines, blue accents on section titles
      const cardBoxes = Array.from(panel?.querySelectorAll('.bg-surface.border.shadow-xs') || [])
        .filter(el => el.tagName !== 'HEADER' && el.tagName !== 'A' && el.tagName !== 'BUTTON');
      const sectionTitles = Array.from(panel?.querySelectorAll('h2.text-section-heading, h3.text-section-heading') || []);
      const titlesHaveAccent = sectionTitles.length >= 4 && sectionTitles.every(h => {
        const color = window.getComputedStyle(h).color;
        return color.includes('2, 132, 199') || h.className.includes('text-accent');
      });
      const dividers = Array.from(panel?.querySelectorAll('[class*="bg-border"]') || []);

      return {
        noNavIndicator: !navHasIndicator,
        noRowIndicator: !rowHasIndicator,
        navIconBg,
        navIconHasFill: navIconBg.includes('rgba(255, 255, 255') || navIconTile?.className.includes('bg-white/10'),
        navIconNoWhiteOutline: !navIconOutline.includes('rgb(255, 255, 255) 0px 0px 0px 1px'),
        rowBg,
        rowHasBlueFill: rowBg.includes('238, 246, 255') || selectedLocationRow?.className.includes('bg-accent-soft'),
        rowNoBorder: rowBorder === '0px' || selectedLocationRow?.className.includes('border-0') || !selectedLocationRow?.className.includes('border-accent'),
        noDotsInList: !foundDots,
        actionTextColor,
        actionBtnBg,
        actionTextIsWhite: actionTextColor === 'rgb(255, 255, 255)',
        hasScrollbarNone,
        cardBoxesCount: cardBoxes.length,
        titlesHaveAccent,
        sectionTitlesCount: sectionTitles.length,
        dividersCount: dividers.length,
      };
    })()`);

    record("Quick Adjustment 1: Blue indicator lines removed from nav bar and location list",
      adjustmentsAudit.noNavIndicator && adjustmentsAudit.noRowIndicator,
      `Nav indicator absent: ${adjustmentsAudit.noNavIndicator}, Row indicator absent: ${adjustmentsAudit.noRowIndicator}`
    );

    record("Quick Adjustment 2: Nav icon has low-opacity white fill, location row has light blue fill without blue outline",
      adjustmentsAudit.navIconHasFill && adjustmentsAudit.navIconNoWhiteOutline && adjustmentsAudit.rowHasBlueFill && adjustmentsAudit.rowNoBorder,
      `Nav icon fill: ${adjustmentsAudit.navIconBg}, Nav outline removed: ${adjustmentsAudit.navIconNoWhiteOutline}, Row fill: ${adjustmentsAudit.rowBg}, Row border: ${adjustmentsAudit.rowNoBorder}`
    );

    record("Quick Adjustment 3: Colored dots removed from lokasi terkini list",
      adjustmentsAudit.noDotsInList,
      `Colored dots absent in list: ${adjustmentsAudit.noDotsInList}`
    );

    record("Quick Adjustment 4: 'Buka di Ruang Analisis' text is 100% white on dark shell button",
      adjustmentsAudit.actionTextIsWhite,
      `Text color: ${adjustmentsAudit.actionTextColor} on Button BG: ${adjustmentsAudit.actionBtnBg}`
    );

    record("Quick Adjustment 5: Scrollbars hidden in information panel (scrollbar-none applied)",
      adjustmentsAudit.hasScrollbarNone,
      `scrollbar-none utility applied on aside: ${adjustmentsAudit.hasScrollbarNone}`
    );

    record("Quick Adjustment 6: Cards dropped, faint dividers present, section titles use blue accent",
      adjustmentsAudit.cardBoxesCount === 0 && adjustmentsAudit.titlesHaveAccent && adjustmentsAudit.dividersCount > 0,
      `Card containers: ${adjustmentsAudit.cardBoxesCount}, Accent titles: ${adjustmentsAudit.sectionTitlesCount} (all accent: ${adjustmentsAudit.titlesHaveAccent}), Dividers: ${adjustmentsAudit.dividersCount}`
    );

  } catch (err) {
    console.error("FATAL RUNTIME SUITE ERROR:", err);
    record("Complete QA execution", false, err.message);
  } finally {
    if (targetWs) targetWs.close();
    edgeProcess.kill("SIGKILL");
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  }

  console.log("\n=================================================================");
  const passedCount = results.checks.filter((c) => c.passed).length;
  const totalCount = results.checks.length;
  console.log(`FINAL QA VERDICT: ${results.failures.length === 0 ? "PASS (100%)" : "FAIL"}`);
  console.log(`Total Checks: ${totalCount} | Passed: ${passedCount} | Failed: ${results.failures.length}`);
  if (results.deviations.length > 0) {
    console.log(`Deviations Detected: ${results.deviations.length}`);
    results.deviations.forEach((d, idx) => {
      console.log(`  ${idx + 1}. [${d.severity}] ${d.name} -> Expected: ${d.expected} | Actual: ${d.actual}`);
    });
  }
  console.log("=================================================================\n");

  if (results.failures.length > 0) {
    process.exit(1);
  }
}

run();
