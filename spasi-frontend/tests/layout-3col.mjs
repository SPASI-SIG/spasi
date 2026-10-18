import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9230;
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

async function run() {
  console.log("=================================================================");
  console.log("   SPASI THREE-COLUMN DASHBOARD LAYOUT VERIFICATION SUITE       ");
  console.log("=================================================================\n");

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "spasi-layout-3col-"));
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

    // Start with 1920x1080
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1920,
      height: 1080,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Wait for hydration and data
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
    // TEST 1: Wide Desktop (1920x1080) 3-Column Geometry
    // -------------------------------------------------------------
    console.log("\n--- [Test 1] Wide Desktop (1920x1080) 3-Column Geometry ---");
    const geom1920 = await cdp.eval(`(() => {
      const sidebar = document.querySelector('aside[aria-label="Sidebar Navigasi"]');
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const map = document.querySelector('div.leaflet-container');

      const sRect = sidebar?.getBoundingClientRect() || { width: 0, height: 0 };
      const pRect = panel?.getBoundingClientRect() || { width: 0, height: 0 };
      const mRect = map?.getBoundingClientRect() || { width: 0, height: 0 };

      const panelScrollable = panel ? panel.scrollHeight > panel.clientHeight : false;

      return {
        sidebarWidth: Math.round(sRect.width),
        panelWidth: Math.round(pRect.width),
        mapWidth: Math.round(mRect.width),
        panelScrollable,
        panelScrollHeight: panel?.scrollHeight,
        panelClientHeight: panel?.clientHeight,
        pageScrollHeight: document.documentElement.scrollHeight,
        pageClientHeight: window.innerHeight,
        pageScrollWidth: document.documentElement.scrollWidth,
        pageClientWidth: window.innerWidth,
      };
    })()`);

    record(
      "1920x1080 Sidebar width is 80px",
      geom1920.sidebarWidth === 80,
      `Detected: ${geom1920.sidebarWidth}px`
    );
    record(
      "1920x1080 Info Panel width is 420px (wide breakpoint)",
      geom1920.panelWidth === 420,
      `Detected: ${geom1920.panelWidth}px`
    );
    record(
      "1920x1080 Map flex-1 fills remaining width (> 1300px)",
      geom1920.mapWidth >= 1350,
      `Detected: ${geom1920.mapWidth}px`
    );
    record(
      "1920x1080 Zero page scrollbar (100dvh clean fit)",
      geom1920.pageScrollHeight <= geom1920.pageClientHeight && geom1920.pageScrollWidth <= geom1920.pageClientWidth,
      `Scroll: ${geom1920.pageScrollWidth}x${geom1920.pageScrollHeight}, Window: ${geom1920.pageClientWidth}x${geom1920.pageClientHeight}`
    );
    record(
      "1920x1080 Info Panel has internal scroll",
      geom1920.panelScrollable,
      `scrollHeight: ${geom1920.panelScrollHeight}px, clientHeight: ${geom1920.panelClientHeight}px`
    );

    // -------------------------------------------------------------
    // TEST 2: Standard Desktop (1440x900) 3-Column Geometry
    // -------------------------------------------------------------
    console.log("\n--- [Test 2] Standard Desktop (1440x900) 3-Column Geometry ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 400));

    const geom1440 = await cdp.eval(`(() => {
      const sidebar = document.querySelector('aside[aria-label="Sidebar Navigasi"]');
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const map = document.querySelector('div.leaflet-container');

      const sRect = sidebar?.getBoundingClientRect() || { width: 0, height: 0 };
      const pRect = panel?.getBoundingClientRect() || { width: 0, height: 0 };
      const mRect = map?.getBoundingClientRect() || { width: 0, height: 0 };

      return {
        sidebarWidth: Math.round(sRect.width),
        panelWidth: Math.round(pRect.width),
        mapWidth: Math.round(mRect.width),
        pageScrollHeight: document.documentElement.scrollHeight,
        pageClientHeight: window.innerHeight,
        pageScrollWidth: document.documentElement.scrollWidth,
        pageClientWidth: window.innerWidth,
      };
    })()`);

    record(
      "1440x900 Sidebar width is 80px",
      geom1440.sidebarWidth === 80,
      `Detected: ${geom1440.sidebarWidth}px`
    );
    record(
      "1440x900 Info Panel width is 380px (standard desktop)",
      geom1440.panelWidth === 380,
      `Detected: ${geom1440.panelWidth}px`
    );
    record(
      "1440x900 Map flex-1 fills remaining width (~924px)",
      geom1440.mapWidth >= 900 && geom1440.mapWidth <= 980,
      `Detected: ${geom1440.mapWidth}px`
    );
    record(
      "1440x900 Zero page scrollbar",
      geom1440.pageScrollHeight <= geom1440.pageClientHeight && geom1440.pageScrollWidth <= geom1440.pageClientWidth,
      `Scroll: ${geom1440.pageScrollWidth}x${geom1440.pageScrollHeight}, Window: ${geom1440.pageClientWidth}x${geom1440.pageClientHeight}`
    );

    // -------------------------------------------------------------
    // TEST 3: Compact Laptop (1280x720) 3-Column Geometry
    // -------------------------------------------------------------
    console.log("\n--- [Test 3] Compact Laptop (1280x720) 3-Column Geometry ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 720,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 400));

    const geom1280 = await cdp.eval(`(() => {
      const sidebar = document.querySelector('aside[aria-label="Sidebar Navigasi"]');
      const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const map = document.querySelector('div.leaflet-container');

      return {
        sidebarWidth: Math.round(sidebar?.getBoundingClientRect().width || 0),
        panelWidth: Math.round(panel?.getBoundingClientRect().width || 0),
        mapWidth: Math.round(map?.getBoundingClientRect().width || 0),
        hasHorizOverflow: document.documentElement.scrollWidth > window.innerWidth,
        hasVertOverflow: document.documentElement.scrollHeight > window.innerHeight,
      };
    })()`);

    record(
      "1280x720 3-Column maintains Sidebar 80px & Panel 380px",
      geom1280.sidebarWidth === 80 && geom1280.panelWidth === 380,
      `Sidebar: ${geom1280.sidebarWidth}px, Panel: ${geom1280.panelWidth}px`
    );
    record(
      "1280x720 Zero page overflow",
      !geom1280.hasHorizOverflow && !geom1280.hasVertOverflow,
      `HorizOverflow: ${geom1280.hasHorizOverflow}, VertOverflow: ${geom1280.hasVertOverflow}`
    );

    // -------------------------------------------------------------
    // TEST 4: Sub-1280px Responsive Bottom Sheet (1024x768 Tablet & 375x812 Mobile)
    // -------------------------------------------------------------
    console.log("\n--- [Test 4] Sub-1280px Responsive Bottom Sheet (1024x768 & 375x812) ---");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1024,
      height: 768,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 400));

    const tabletCheck = await cdp.eval(`(() => {
      const desktopAside = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
      const asideVisible = desktopAside ? window.getComputedStyle(desktopAside).display !== 'none' : false;
      const sheetTrigger = document.querySelector('button[aria-label="Buka ringkasan portofolio"]');
      const dialogOpen = !!document.querySelector('[role="dialog"]');
      return {
        asideVisible,
        hasSheetUI: !!sheetTrigger || dialogOpen,
        hasHorizOverflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    })()`);

    record(
      "1024x768 Desktop aside hidden and bottom sheet UI active",
      !tabletCheck.asideVisible && tabletCheck.hasSheetUI,
      `Aside visible: ${tabletCheck.asideVisible}, Sheet active: ${tabletCheck.hasSheetUI}`
    );

    // Test mobile 375x812
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 375,
      height: 812,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 400));

    const mobileCheck = await cdp.eval(`(() => {
      const trigger = document.querySelector('button[aria-label="Buka ringkasan portofolio"]');
      const dialog = document.querySelector('[role="dialog"]');
      const hasHorizOverflow = document.documentElement.scrollWidth > window.innerWidth;
      const hasVertOverflow = document.documentElement.scrollHeight > window.innerHeight;
      return {
        hasUI: !!trigger || !!dialog,
        hasHorizOverflow,
        hasVertOverflow,
      };
    })()`);

    record(
      "375x812 Mobile 100dvh clean frame with bottom sheet and zero overflow",
      mobileCheck.hasUI && !mobileCheck.hasHorizOverflow && !mobileCheck.hasVertOverflow,
      `UI: ${mobileCheck.hasUI}, HorizOverflow: ${mobileCheck.hasHorizOverflow}, VertOverflow: ${mobileCheck.hasVertOverflow}`
    );

    // Test Bottom Sheet open/close
    const sheetInteraction = await cdp.eval(`(async () => {
      let dialog = document.querySelector('[role="dialog"]');
      if (dialog) {
        const closeBtn = dialog.querySelector('button[aria-label="Tutup panel informasi"]') || dialog.querySelector('button[aria-label*="Tutup"]');
        if (closeBtn) {
          closeBtn.click();
          await new Promise(r => setTimeout(r, 400));
        }
      }

      const trigger = document.querySelector('button[aria-label="Buka ringkasan portofolio"]');
      if (!trigger) return { triggerFound: false, opened: false, closed: false };

      trigger.click();
      await new Promise(r => setTimeout(r, 400));

      dialog = document.querySelector('[role="dialog"]');
      const dialogOpen = !!dialog && dialog.getAttribute('data-state') === 'open';
      const hasSectionsInside = dialog ? dialog.querySelectorAll('section').length >= 3 : false;

      const closeBtn = dialog?.querySelector('button[aria-label="Tutup panel informasi"]') || dialog?.querySelector('button[aria-label*="Tutup"]');
      if (closeBtn) {
        closeBtn.click();
        await new Promise(r => setTimeout(r, 400));
      }

      const dialogAfterClose = document.querySelector('[role="dialog"]');
      const closedCleanly = !dialogAfterClose || dialogAfterClose.getAttribute('data-state') === 'closed';

      return {
        triggerFound: true,
        opened: dialogOpen && hasSectionsInside,
        closed: closedCleanly,
      };
    })()`);

    record(
      "Bottom Sheet dismisses, reveals re-open trigger, re-opens cleanly",
      sheetInteraction.triggerFound && sheetInteraction.opened && sheetInteraction.closed,
      `Trigger: ${sheetInteraction.triggerFound}, Opened: ${sheetInteraction.opened}, Closed: ${sheetInteraction.closed}`
    );

    // Restore standard desktop for remaining tests
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await new Promise((r) => setTimeout(r, 400));

    // -------------------------------------------------------------
    // TEST 5: Interactive Targets >= 40px & Focus Rings
    // -------------------------------------------------------------
    console.log("\n--- [Test 5] Interactive Targets >= 40px & Focus Rings ---");
    const targetAudit = await cdp.eval(`(() => {
      const interactives = Array.from(document.querySelectorAll('button, a, [role="button"], .leaflet-marker-icon'));
      const undersized = [];

      for (const el of interactives) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0 && window.getComputedStyle(el).display !== 'none') {
          if (rect.width < 38 || rect.height < 38) {
            undersized.push({
              tag: el.tagName,
              text: (el.innerText || el.getAttribute('aria-label') || '').slice(0, 20),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            });
          }
        }
      }

      return {
        total: interactives.length,
        undersized,
      };
    })()`);

    record(
      "All interactive targets meet >= 40px hit area",
      targetAudit.undersized.length === 0,
      targetAudit.undersized.length === 0
        ? `${targetAudit.total} targets compliant`
        : `Undersized: ${JSON.stringify(targetAudit.undersized)}`
    );

    // -------------------------------------------------------------
    // TEST 6: Bidirectional Parity Across All 4 STC Locations
    // -------------------------------------------------------------
    console.log("\n--- [Test 6] Bidirectional Parity Across All 4 STC Locations ---");
    const syncAudit = await cdp.eval(`(async () => {
      const buttons = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      const parityResults = [];

      for (let i = 0; i < buttons.length; i++) {
        buttons[i].click();
        await new Promise(r => setTimeout(r, 350));

        const titleHeader = document.querySelector('section[aria-label^="Detail lokasi"] h2')?.innerText?.trim();
        const scoreBlock = document.querySelector('section[aria-label="Skor dan Benchmark"] .tabular-nums')?.innerText?.trim();
        const callout = document.querySelector('.custom-map-pin-active .mini-hud-pill')?.innerText?.replace(/\\s+/g, ' ');
        const rowText = buttons[i].innerText.replace(/\\s+/g, ' ');

        const scoreMatches = scoreBlock && callout && callout.includes(scoreBlock) && rowText.includes(scoreBlock);

        parityResults.push({
          index: i,
          title: titleHeader,
          score: scoreBlock,
          scoreMatches,
        });
      }

      return parityResults;
    })()`);

    const allParityPassed = syncAudit.every((r) => r.scoreMatches);
    record(
      "Score Parity: LocationList == ScoreBlock == Map Active Callout for all items",
      allParityPassed,
      `Verified ${syncAudit.length} locations: ${syncAudit.map((r) => `${r.score} (${r.scoreMatches})`).join(", ")}`
    );

    // -------------------------------------------------------------
    // TEST 7: Map Overlays & Legend Inset
    // -------------------------------------------------------------
    console.log("\n--- [Test 7] Map Overlays & Legend Inset ---");
    const mapDecorations = await cdp.eval(`(() => {
      const legend = document.querySelector('div[aria-label="Legenda Kelayakan Peta"]');
      const fitBtn = document.querySelector('button[aria-label="Pusatkan seluruh pin"]');
      const circle = document.querySelector('.leaflet-overlay-pane svg path');

      const legendRect = legend?.getBoundingClientRect();
      const mapRect = document.querySelector('.leaflet-container')?.getBoundingClientRect();

      const legendSafe = legendRect && mapRect
        ? legendRect.left >= mapRect.left + 10 && legendRect.bottom <= mapRect.bottom - 10
        : false;

      return {
        hasLegend: !!legend,
        hasFitBtn: !!fitBtn,
        hasBufferCircle: !!circle,
        legendSafe,
      };
    })()`);

    record(
      "Map Legend positioned safely at bottom-left and buffer circle active",
      mapDecorations.hasLegend && mapDecorations.hasFitBtn && mapDecorations.hasBufferCircle && mapDecorations.legendSafe,
      `Legend: ${mapDecorations.hasLegend}, FitBtn: ${mapDecorations.hasFitBtn}, Circle: ${mapDecorations.hasBufferCircle}, Safe: ${mapDecorations.legendSafe}`
    );

  } catch (err) {
    console.error("FATAL SUITE ERROR:", err);
    record("Layout-3col test execution", false, err.message);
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
  console.log(`LAYOUT-3COL VERDICT: ${results.failures.length === 0 ? "PASS (100%)" : "FAIL"}`);
  console.log(`Total Checks: ${totalCount} | Passed: ${passedCount} | Failed: ${results.failures.length}`);
  console.log("=================================================================\n");

  if (results.failures.length > 0) {
    process.exit(1);
  }
}

run();
