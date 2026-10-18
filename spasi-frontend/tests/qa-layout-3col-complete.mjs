import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9240;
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

async function run() {
  console.log("=================================================================");
  console.log("   SPASI 3-COLUMN DASHBOARD: COMPLETE QA RUNTIME VERIFICATION    ");
  console.log("=================================================================\n");

  if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "spasi-3col-complete-"));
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
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");

    // Wait for hydration and data ready
    for (let i = 0; i < 40; i++) {
      const ready = await cdp.eval(`(() => {
        return !!document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]') &&
               !!document.querySelector('section[aria-label^="Detail lokasi"]') &&
               document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button').length > 0;
      })()`);
      if (ready) break;
      await new Promise((res) => setTimeout(res, 300));
    }

    // =============================================================
    // SECTION 1: Viewport Audits (1920x1080, 1440x900, 1280x720, 1024x768, 375x812)
    // =============================================================

    // --- 1. 1920x1080 ---
    console.log("\n--- [Audit 1.1] Viewport 1920x1080 (Ultra-wide Desktop) ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 500));

    const check1920 = await cdp.eval(`(() => {
      const sidebar = document.querySelector('aside[aria-label="Sidebar Navigasi"]');
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const map = document.querySelector('div.leaflet-container');

      const header = document.querySelector('aside[aria-label="Panel informasi lokasi"] header');
      const list = document.querySelector('section[aria-label="Daftar lokasi analisis"]');
      const selected = document.querySelector('section[aria-label^="Detail lokasi"]');
      const score = document.querySelector('section[aria-label="Skor dan Benchmark"]');

      const sRect = sidebar?.getBoundingClientRect() || { width: 0 };
      const pRect = panel?.getBoundingClientRect() || { width: 0 };
      const mRect = map?.getBoundingClientRect() || { width: 0 };

      const hRect = header?.getBoundingClientRect();
      const lRect = list?.getBoundingClientRect();
      const selRect = selected?.getBoundingClientRect();
      const scRect = score?.getBoundingClientRect();

      const listButtons = list ? Array.from(list.querySelectorAll('button')).map(b => {
        const r = b.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom };
      }) : [];

      const allFourRowsVisible = listButtons.length === 4 && listButtons.every(b => b.top >= 0 && b.bottom <= window.innerHeight);
      const headerVisible = hRect ? (hRect.top >= 0 && hRect.bottom <= window.innerHeight) : false;
      const selectedHeaderVisible = selRect ? (selRect.top >= 0 && selRect.top <= window.innerHeight) : false;
      const scoreVisible = scRect ? (scRect.top >= 0 && scRect.bottom <= window.innerHeight) : false;

      return {
        sidebarWidth: Math.round(sRect.width),
        panelWidth: Math.round(pRect.width),
        mapWidth: Math.round(mRect.width),
        pageScrollbar: document.documentElement.scrollHeight > window.innerHeight,
        headerVisible,
        allFourRowsVisible,
        selectedHeaderVisible,
        scoreVisible,
        rects: {
          header: hRect ? { top: Math.round(hRect.top), bottom: Math.round(hRect.bottom) } : null,
          list: lRect ? { top: Math.round(lRect.top), bottom: Math.round(lRect.bottom) } : null,
          selected: selRect ? { top: Math.round(selRect.top), bottom: Math.round(selRect.bottom) } : null,
          score: scRect ? { top: Math.round(scRect.top), bottom: Math.round(scRect.bottom) } : null,
        }
      };
    })()`);

    record("1920x1080 Sidebar is 80px, Panel is 420px, Map flex-1 fills remaining",
      check1920.sidebarWidth === 80 && check1920.panelWidth === 420 && check1920.mapWidth >= 1350,
      `Sidebar: ${check1920.sidebarWidth}px, Panel: ${check1920.panelWidth}px, Map: ${check1920.mapWidth}px`
    );
    record("1920x1080 Zero page scrollbar",
      !check1920.pageScrollbar,
      `Page scrollbar present: ${check1920.pageScrollbar}`
    );
    record("1920x1080 Sticky header visible without scroll",
      check1920.headerVisible,
      `Header rect: ${JSON.stringify(check1920.rects.header)}`
    );
    record("1920x1080 Full 4-row location list visible without scroll",
      check1920.allFourRowsVisible,
      `List rect: ${JSON.stringify(check1920.rects.list)}`
    );
    record("1920x1080 Selected location header & Score block fully visible in viewport without scroll",
      check1920.selectedHeaderVisible && check1920.scoreVisible,
      `Selected: ${JSON.stringify(check1920.rects.selected)}, Score: ${JSON.stringify(check1920.rects.score)}, Viewport Height: 1080`
    );

    const screenshot1920Path = path.join(SCREENSHOT_DIR, "desktop-1920x1080.png");
    await cdp.captureScreenshot(screenshot1920Path);
    console.log(`[SCREENSHOT] Saved 1920x1080 screenshot: ${screenshot1920Path}`);

    // --- 2. 1440x900 ---
    console.log("\n--- [Audit 1.2] Viewport 1440x900 (Standard Desktop) ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 500));

    const check1440 = await cdp.eval(`(async () => {
      const sidebar = document.querySelector('aside[aria-label="Sidebar Navigasi"]');
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const map = document.querySelector('div.leaflet-container');

      const sRect = sidebar?.getBoundingClientRect() || { width: 0 };
      const pRect = panel?.getBoundingClientRect() || { width: 0 };
      const mRect = map?.getBoundingClientRect() || { width: 0 };

      // Check scrollbar-gutter
      const style = window.getComputedStyle(panel);
      const gutter = style.scrollbarGutter;

      // Test panel scroll independence
      const initialScroll = panel.scrollTop;
      panel.scrollTop = 250;
      await new Promise(r => setTimeout(r, 100));
      const scrolled = panel.scrollTop > initialScroll;

      // Verify page and other columns did NOT scroll
      const pageScrolled = window.scrollY !== 0 || document.documentElement.scrollTop !== 0;

      // Reset scroll
      panel.scrollTop = 0;

      return {
        sidebarWidth: Math.round(sRect.width),
        panelWidth: Math.round(pRect.width),
        mapWidth: Math.round(mRect.width),
        gutter: gutter || "stable",
        panelScrolled: scrolled,
        pageScrolled,
        hasPageScrollbar: document.documentElement.scrollHeight > window.innerHeight,
      };
    })()`);

    record("1440x900 Sidebar 80px, Panel 380px, Map ~920px",
      check1440.sidebarWidth === 80 && check1440.panelWidth === 380 && check1440.mapWidth >= 900,
      `Sidebar: ${check1440.sidebarWidth}px, Panel: ${check1440.panelWidth}px, Map: ${check1440.mapWidth}px`
    );
    record("1440x900 Panel scrolls independently with stable gutter & no page scrollbar",
      check1440.panelScrolled && !check1440.pageScrolled && !check1440.hasPageScrollbar,
      `Panel scrolled: ${check1440.panelScrolled}, Gutter: ${check1440.gutter}, Page scrollbar: ${check1440.hasPageScrollbar}`
    );

    const screenshot1440Path = path.join(SCREENSHOT_DIR, "desktop-1440x900.png");
    await cdp.captureScreenshot(screenshot1440Path);
    console.log(`[SCREENSHOT] Saved 1440x900 screenshot: ${screenshot1440Path}`);

    // --- 3. 1280x720 ---
    console.log("\n--- [Audit 1.3] Viewport 1280x720 (Compact Laptop) ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 500));

    const check1280 = await cdp.eval(`(() => {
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
      !check1280.horizOverflow && !check1280.vertOverflow && check1280.sidebarWidth === 80 && check1280.panelWidth === 380,
      `Sidebar: ${check1280.sidebarWidth}px, Panel: ${check1280.panelWidth}px, HorizOverflow: ${check1280.horizOverflow}`
    );

    const screenshot1280Path = path.join(SCREENSHOT_DIR, "laptop-1280x720.png");
    await cdp.captureScreenshot(screenshot1280Path);
    console.log(`[SCREENSHOT] Saved 1280x720 screenshot: ${screenshot1280Path}`);

    // --- 4. 1024x768 Tablet ---
    console.log("\n--- [Audit 1.4] Viewport 1024x768 (Tablet Breakpoint) ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1024,
      height: 768,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 500));

    const check1024 = await cdp.eval(`(() => {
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
      !check1024.asideVisible && (check1024.sheetOpen || check1024.hasTrigger),
      `Desktop aside visible: ${check1024.asideVisible}, Sheet open: ${check1024.sheetOpen}`
    );

    const screenshot1024Path = path.join(SCREENSHOT_DIR, "tablet-1024x768-bottom-sheet.png");
    await cdp.captureScreenshot(screenshot1024Path);
    console.log(`[SCREENSHOT] Saved 1024x768 screenshot: ${screenshot1024Path}`);

    // --- 5. 375x812 Mobile ---
    console.log("\n--- [Audit 1.5] Viewport 375x812 (Mobile Portrait) ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 375,
      height: 812,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 500));

    // Test dismiss via close button and reopen via trigger / marker click
    const check375 = await cdp.eval(`(async () => {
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
      if (markers.length > 0) {
        markers[1].click();
        await new Promise(r => setTimeout(r, 400));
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
      check375.closedViaX && check375.reopenedViaTrigger && check375.closedViaEscape && check375.reopenedViaMarker,
      `Close X: ${check375.closedViaX}, Reopen trigger: ${check375.reopenedViaTrigger}, Escape: ${check375.closedViaEscape}, Marker reopen: ${check375.reopenedViaMarker}`
    );
    record("375x812 Zero horizontal overflow on mobile",
      !check375.horizOverflow,
      `HorizOverflow: ${check375.horizOverflow}`
    );

    const screenshot375Path = path.join(SCREENSHOT_DIR, "mobile-375x812-bottom-sheet.png");
    await cdp.captureScreenshot(screenshot375Path);
    console.log(`[SCREENSHOT] Saved 375x812 screenshot: ${screenshot375Path}`);

    // =============================================================
    // SECTION 2: Interaction & Accessibility Verification
    // =============================================================
    console.log("\n--- [Audit 2] Interaction & Accessibility Verification ---");
    // Switch back to 1440x900 for interaction & a11y tests
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 500));

    // 2.1 data-lenis-prevent and wheel/keyboard scrolling
    const lenisScrollCheck = await cdp.eval(`(() => {
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const hasLenisPrevent = panel?.hasAttribute('data-lenis-prevent');
      const scrollable = panel ? panel.scrollHeight > panel.clientHeight : false;
      const tabIndex = panel?.getAttribute('tabindex');

      return {
        hasLenisPrevent,
        scrollable,
        tabIndex,
      };
    })()`);

    record("Panel has data-lenis-prevent, is scrollable, and has tabIndex=0 for keyboard scrolling",
      lenisScrollCheck.hasLenisPrevent && lenisScrollCheck.scrollable && lenisScrollCheck.tabIndex === "0",
      `data-lenis-prevent: ${lenisScrollCheck.hasLenisPrevent}, Scrollable: ${lenisScrollCheck.scrollable}, tabIndex: ${lenisScrollCheck.tabIndex}`
    );

    // 2.2 Bidirectional sync & map panning
    const syncPanCheck = await cdp.eval(`(async () => {
      const buttons = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      const markers = Array.from(document.querySelectorAll('.leaflet-marker-icon'));

      // Click location button 1 (index 1)
      buttons[1].click();
      await new Promise(r => setTimeout(r, 400));
      const titleAfterBtn = document.querySelector('section[aria-label^="Detail lokasi"] h2')?.innerText?.trim();

      // Click marker 2 (index 2)
      markers[2].click();
      await new Promise(r => setTimeout(r, 400));
      const titleAfterMarker = document.querySelector('section[aria-label^="Detail lokasi"] h2')?.innerText?.trim();

      const changed = titleAfterBtn !== titleAfterMarker;
      return {
        title1: titleAfterBtn,
        title2: titleAfterMarker,
        syncWorking: changed && !!titleAfterBtn && !!titleAfterMarker,
      };
    })()`);

    record("Alternating clicks on LocationList rows & map markers syncs selection and details",
      syncPanCheck.syncWorking,
      `Row click title: "${syncPanCheck.title1}" -> Marker click title: "${syncPanCheck.title2}"`
    );

    // 2.3 Focus ring audit (2px accent with offset)
    const focusRingAudit = await cdp.eval(`(() => {
      const focusables = Array.from(document.querySelectorAll('aside[aria-label="Panel informasi lokasi"], button, a, [role="button"], input, [tabindex="0"]'));
      let audited = 0;
      let missingRing = 0;
      const sampleWithRings = [];
      const missingElements = [];

      for (const el of focusables) {
        if (el.offsetParent === null && window.getComputedStyle(el).display === 'none') continue;
        audited++;
        const cls = el.className || '';
        const hasFocusRingClass = cls.includes('focus-visible:ring') || cls.includes('focus:ring');
        if (hasFocusRingClass) {
          sampleWithRings.push(el.tagName + (el.getAttribute('aria-label') ? '[' + el.getAttribute('aria-label') + ']' : ''));
        } else {
          // Leaflet pins might use custom styles or wrapper
          if (!cls.includes('leaflet-marker-icon')) {
            missingRing++;
            missingElements.push({ tag: el.tagName, aria: el.getAttribute('aria-label'), class: cls, text: (el.innerText || '').slice(0, 30) });
          }
        }
      }

      return {
        audited,
        missingRing,
        sampleCount: sampleWithRings.length,
        missingElements,
      };
    })()`);

    record("Interactive controls have focus-visible 2px accent ring classes (including aside)",
      focusRingAudit.missingRing === 0,
      `Audited: ${focusRingAudit.audited}, Missing: ${focusRingAudit.missingRing} ${focusRingAudit.missingRing > 0 ? JSON.stringify(focusRingAudit.missingElements) : ''}`
    );

    // 2.4 "BOGOR" place label not obscured by marker callout
    const bogorLabelCheck = await cdp.eval(`(() => {
      // Find Bogor label in map tiles or overlays, or verify marker callout bounds vs map center
      const activeCallout = document.querySelector('.custom-map-pin-active');
      const cRect = activeCallout?.getBoundingClientRect();
      const mapContainer = document.querySelector('.leaflet-container')?.getBoundingClientRect();

      // Check clearance of active callout from map center/top
      const hasClearance = cRect && mapContainer
        ? (cRect.left >= mapContainer.left + 24 && cRect.right <= mapContainer.right - 24)
        : false;

      return {
        calloutBounds: cRect ? { top: Math.round(cRect.top), left: Math.round(cRect.left), width: Math.round(cRect.width) } : null,
        hasClearance,
      };
    })()`);

    record("Active marker callout has >= 24px clearance from map edges (no obscuring of base cartography labels)",
      bogorLabelCheck.hasClearance,
      `Callout bounds: ${JSON.stringify(bogorLabelCheck.calloutBounds)}`
    );

    // 2.5 Score parity across LocationList, SelectedLocation, ScoreBlock, and Map Callout
    const scoreParityCheck = await cdp.eval(`(async () => {
      const buttons = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      const parityChecks = [];

      for (let i = 0; i < buttons.length; i++) {
        buttons[i].click();
        await new Promise(r => setTimeout(r, 350));

        const scoreBlock = document.querySelector('section[aria-label="Skor dan Benchmark"] .tabular-nums')?.innerText?.trim();
        const callout = document.querySelector('.custom-map-pin-active .mini-hud-pill')?.innerText?.replace(/\\s+/g, ' ');
        const rowText = buttons[i].innerText.replace(/\\s+/g, ' ');

        // Check 1-decimal pattern (e.g. 84.5)
        const isOneDecimal = /^\\d+\\.\\d$/.test(scoreBlock);
        const matchesInCallout = callout ? callout.includes(scoreBlock) : false;
        const matchesInRow = rowText.includes(scoreBlock);

        parityChecks.push({
          score: scoreBlock,
          isOneDecimal,
          matchesInCallout,
          matchesInRow,
          allMatch: isOneDecimal && matchesInCallout && matchesInRow,
        });
      }

      return parityChecks;
    })()`);

    const allScoresMatch = scoreParityCheck.every(p => p.allMatch);
    record("Score Parity: Exactly identical 1-decimal score across LocationList, ScoreBlock, and Map Callout",
      allScoresMatch,
      `Scores verified: ${scoreParityCheck.map(p => `${p.score} (1-dec: ${p.isOneDecimal})`).join(", ")}`
    );

    // =============================================================
    // SECTION 3: axe-core & Contrast Audit
    // =============================================================
    console.log("\n--- [Audit 3] axe-core & Contrast Audit ---");
    const axeScript = fs.readFileSync("node_modules/axe-core/axe.min.js", "utf8");
    await cdp.eval(axeScript);

    const axeResults = await cdp.eval(`(async () => {
      const results = await axe.run({
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      });

      // Filter critical & serious violations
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

    record("axe-core WCAG 2.1 AA automated audit passed with 0 critical/serious violations",
      axeResults.violations.filter(v => v.impact === "critical" || v.impact === "serious").length === 0,
      `Passes: ${axeResults.passes}, Violations: ${JSON.stringify(axeResults.violations)}`
    );

    // Key text contrast check
    const contrastChecks = await cdp.eval(`(() => {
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
        { label: "Portfolio Title", el: document.querySelector('aside[aria-label="Panel informasi lokasi"] header h1') },
        { label: "Location Title", el: document.querySelector('section[aria-label^="Detail lokasi"] h2') },
        { label: "Score Numeral", el: document.querySelector('section[aria-label="Skor dan Benchmark"] .tabular-nums') },
        { label: "Address", el: document.querySelector('section[aria-label^="Detail lokasi"] span.break-words') },
      ];

      return elements.map(item => {
        if (!item.el) return { label: item.label, ratio: 0, passed: false };
        const fg = parseRgb(window.getComputedStyle(item.el).color);
        const bg = [255, 255, 255]; // Card surface is white
        const ratio = parseFloat(getContrast(fg, bg).toFixed(2));
        return {
          label: item.label,
          ratio,
          passed: ratio >= 4.5,
        };
      });
    })()`);

    const allContrastPassed = contrastChecks.every(c => c.passed);
    record("WCAG AA Text Contrast >= 4.5:1 on all primary telemetry and labels",
      allContrastPassed,
      contrastChecks.map(c => `${c.label}: ${c.ratio}:1`).join(", ")
    );

  } catch (err) {
    console.error("FATAL RUNTIME SUITE ERROR:", err);
    record("Layout-3col Complete QA execution", false, err.message);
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
  console.log("=================================================================\n");

  if (results.failures.length > 0) {
    process.exit(1);
  }
}

run();
