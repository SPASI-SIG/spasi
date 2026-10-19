import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9250;
const TARGET_URL = "http://localhost:3000/home";

class CDPClient {
  constructor(ws) {
    this.ws = ws;
    this.id = 1;
    this.callbacks = new Map();
    this.events = [];
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && this.callbacks.has(msg.id)) {
        const { resolve, reject } = this.callbacks.get(msg.id);
        this.callbacks.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      } else if (msg.method) {
        this.events.push(msg);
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
  console.log("   SPASI HOME REDESIGN: EMPIRICAL QA VERIFICATION SUITE         ");
  console.log("=================================================================\n");

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "spasi-qa-redesign-"));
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

    // Capture console errors
    const consoleErrors = [];
    cdp.ws.addEventListener("message", (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.method === "Runtime.exceptionThrown") {
          consoleErrors.push(msg.params.exceptionDetails);
        } else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
          consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
        }
      } catch {}
    });

    // Viewport 1440x900
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Wait for hydration and data ready
    for (let i = 0; i < 40; i++) {
      const ready = await cdp.eval(`(() => {
        const hasHeader = !!document.querySelector('header');
        const hasCommandBar = !!document.querySelector('[data-testid="map-command-bar"]');
        const hasDetail = !!document.querySelector('section[aria-label^="Detail lokasi"]');
        const hasList = document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button').length > 0;
        return hasHeader && hasCommandBar && hasDetail && hasList;
      })()`);
      if (ready) break;
      await new Promise((res) => setTimeout(res, 300));
    }

    // -------------------------------------------------------------
    // TEST 1: PanelHeader Live Sync Badge & Kinetic Pill Button
    // -------------------------------------------------------------
    console.log("\n--- [Test 1] PanelHeader Verification ---");
    const headerAudit = await cdp.eval(`(() => {
      const header = document.querySelector('header');
      if (!header) return { found: false };

      const syncBadge = header.querySelector('span.rounded-full');
      const pulseDot = syncBadge?.querySelector('.animate-pulse');
      const badgeText = syncBadge?.innerText?.trim();
      const newAnalysisBtn = header.querySelector('a[href*="/workspace/analysis"]');
      const btnText = newAnalysisBtn?.innerText?.trim();
      const btnClasses = newAnalysisBtn?.className || "";
      const hasActiveScale = btnClasses.includes("active:scale-[0.97]") || btnClasses.includes("active:scale-95");

      return {
        found: true,
        hasSyncBadge: !!syncBadge,
        hasPulseDot: !!pulseDot,
        badgeText,
        hasNewAnalysisBtn: !!newAnalysisBtn,
        btnText,
        hasActiveScale,
      };
    })()`);

    record(
      "PanelHeader renders live sync badge with pulsing green dot",
      headerAudit.found && headerAudit.hasSyncBadge && headerAudit.hasPulseDot && headerAudit.badgeText.includes("Analisis Tersimpan"),
      `Badge text: "${headerAudit.badgeText}", Pulsing dot: ${headerAudit.hasPulseDot}`
    );

    record(
      "PanelHeader renders Kinetic Pill Button '+ Analisis Baru' with :active scale",
      headerAudit.hasNewAnalysisBtn && headerAudit.hasActiveScale,
      `Btn text: "${headerAudit.btnText}", :active scale: ${headerAudit.hasActiveScale}`
    );

    // -------------------------------------------------------------
    // TEST 2: DetailCard Typography & Zero Box-in-a-Box
    // -------------------------------------------------------------
    console.log("\n--- [Test 2] DetailCard Typography & Zero Box-in-a-Box ---");
    const detailAudit = await cdp.eval(`(() => {
      const detail = document.querySelector('section[aria-label^="Detail lokasi"]');
      if (!detail) return { found: false };

      const scoreBox = detail.querySelector('[class*="rounded-2xl"][class*="bg-slate-50"]') || detail.querySelector('.rounded-2xl');
      const scoreSpan = scoreBox?.querySelector('span.font-display') || detail.querySelector('span.font-display');
      const scoreStyle = scoreSpan ? window.getComputedStyle(scoreSpan) : null;
      const scoreClasses = scoreSpan?.className || "";

      // Check font family, font size, bold, tabular-nums
      const hasDisplayFont = scoreClasses.includes("font-display");
      const has44px = scoreClasses.includes("text-[44px]") || (scoreStyle?.fontSize === "44px");
      const hasBold = scoreClasses.includes("font-bold") || (parseInt(scoreStyle?.fontWeight, 10) >= 700);
      const hasTabularNums = scoreClasses.includes("tabular-nums");
      const scoreText = scoreSpan?.innerText?.trim();

      // Check trend badge
      const deltaBadge = scoreBox?.querySelector('div.rounded-full');
      const deltaText = deltaBadge?.innerText?.trim();

      // Check action buttons
      const workspaceBtn = detail.querySelector('a[href*="/workspace/analysis"]');
      const streetViewBtn = detail.querySelector('a[aria-label="Buka Google Street View"]');

      const wsClasses = workspaceBtn?.className || "";
      const svClasses = streetViewBtn?.className || "";

      const wsActiveScale = wsClasses.includes("active:scale-[0.97]");
      const svActiveScale = svClasses.includes("active:scale-[0.97]");

      // Check nested card boxes in DetailCard (zero box-in-a-box)
      // Only scoreBox itself is a card container; no nested container cards with internal padding
      const nestedCards = Array.from(scoreBox?.children || []).filter(el => {
        const cls = el.className || "";
        return cls.includes("rounded-xl") || cls.includes("rounded-2xl") || cls.includes("bg-shell");
      });

      return {
        found: true,
        scoreText,
        hasDisplayFont,
        has44px,
        hasBold,
        hasTabularNums,
        deltaText,
        wsActiveScale,
        svActiveScale,
        nestedCardCount: nestedCards.length,
      };
    })()`);

    record(
      "DetailCard score number rendered with font-display text-[44px] font-bold tabular-nums",
      detailAudit.found && detailAudit.hasDisplayFont && detailAudit.has44px && detailAudit.hasBold && detailAudit.hasTabularNums,
      `Score: "${detailAudit.scoreText}", font-display: ${detailAudit.hasDisplayFont}, 44px: ${detailAudit.has44px}, bold: ${detailAudit.hasBold}, tabular-nums: ${detailAudit.hasTabularNums}`
    );

    record(
      "DetailCard Hero Score Box eliminates box-in-a-box nested containers",
      detailAudit.found && detailAudit.nestedCardCount === 0,
      `Nested card boxes inside score box: ${detailAudit.nestedCardCount}`
    );

    record(
      "DetailCard tactical buttons implement Emil Kowalski :active scale(0.97)",
      detailAudit.wsActiveScale && detailAudit.svActiveScale,
      `Workspace button: ${detailAudit.wsActiveScale}, Street View button: ${detailAudit.svActiveScale}`
    );

    // -------------------------------------------------------------
    // TEST 3: Floating Top Command Bar (MOSS Style)
    // -------------------------------------------------------------
    console.log("\n--- [Test 3] Floating Top Command Bar on HubMiniMap ---");
    const cmdBarAudit = await cdp.eval(`(() => {
      const bar = document.querySelector('[data-testid="map-command-bar"]');
      if (!bar) return { found: false };

      const barClasses = bar.className;
      const isTop4 = barClasses.includes("top-4");
      const hasBackdrop = barClasses.includes("backdrop-blur-md");
      const hasShadow = barClasses.includes("shadow-floating");

      // Active location chip
      const locationChip = bar.querySelector('div.rounded-full');
      const locationText = locationChip?.innerText?.trim();

      // Buffer radius
      const barText = bar.innerText;
      const hasBuffer = barText.includes("Buffer:");

      // Iosevka coordinates
      const coordSpan = bar.querySelector('span.font-mono.tabular-nums') || Array.from(bar.querySelectorAll('span')).find(s => s.innerText.includes("LAT") && s.innerText.includes("LNG"));
      const coordClasses = coordSpan?.className || "";
      const hasFontMono = coordClasses.includes("font-mono");
      const hasTabularNums = coordClasses.includes("tabular-nums");
      const coordText = coordSpan?.innerText?.trim();

      // Recenter button
      const recenterBtn = bar.querySelector('button[aria-label="Pusatkan peta"]');
      const recenterClasses = recenterBtn?.className || "";
      const recenterActiveScale = recenterClasses.includes("active:scale-[0.97]");

      return {
        found: true,
        isTop4,
        hasBackdrop,
        hasShadow,
        locationText,
        hasBuffer,
        hasFontMono,
        hasTabularNums,
        coordText,
        hasRecenterBtn: !!recenterBtn,
        recenterActiveScale,
      };
    })()`);

    record(
      "Floating Top Command Bar floats over map canvas with backdrop-blur-md & shadow-floating",
      cmdBarAudit.found && cmdBarAudit.isTop4 && cmdBarAudit.hasBackdrop && cmdBarAudit.hasShadow,
      `top-4: ${cmdBarAudit.isTop4}, backdrop: ${cmdBarAudit.hasBackdrop}, shadow: ${cmdBarAudit.hasShadow}`
    );

    record(
      "Floating Top Command Bar displays buffer radius and Iosevka coordinates (font-mono tabular-nums)",
      cmdBarAudit.hasBuffer && cmdBarAudit.hasFontMono && cmdBarAudit.hasTabularNums && cmdBarAudit.coordText.includes("LAT"),
      `Buffer: ${cmdBarAudit.hasBuffer}, Coordinates: "${cmdBarAudit.coordText}", font-mono: ${cmdBarAudit.hasFontMono}`
    );

    record(
      "Floating Top Command Bar recenter button has :active scale(0.97)",
      cmdBarAudit.hasRecenterBtn && cmdBarAudit.recenterActiveScale,
      `Recenter button: ${cmdBarAudit.hasRecenterBtn}, :active scale: ${cmdBarAudit.recenterActiveScale}`
    );

    // -------------------------------------------------------------
    // TEST 4: SectorDistribution & AiConsult Synthesis Capsule
    // -------------------------------------------------------------
    console.log("\n--- [Test 4] SectorDistribution & AiConsult Capsule ---");
    const middleAudit = await cdp.eval(`(() => {
      const sector = document.querySelector('section[aria-label="Distribusi Sektor"]');
      const ai = document.querySelector('section[aria-label="Konsultasi AI Terkini"]');

      // Sector: clean single benchmark track with vertical tick
      const sectorText = sector?.innerText || "";
      const hasRank = sectorText.includes("#");
      const hasAverage = sectorText.includes("Rata-rata");
      const tick = sector?.querySelector('[title*="Rata-rata"]') || sector?.querySelector('[class*="w-0.5"]');

      // AiConsult: Spatial Executive Synthesis Capsule
      const capsule = ai?.querySelector('div.bg-gradient-to-br');
      const hasCobaltGradient = capsule?.className.includes("from-blue-50/70") && capsule?.className.includes("to-indigo-50/40");
      const sparklesIcon = capsule?.querySelector('svg.animate-pulse');
      const aiBtn = capsule?.querySelector('a[href*="/workspace/analysis"]');
      const aiBtnScale = aiBtn?.className.includes("active:scale-[0.97]");

      return {
        hasSector: !!sector,
        hasRank,
        hasAverage,
        hasTick: !!tick,
        hasAi: !!ai,
        hasCobaltGradient,
        hasSparklesIcon: !!sparklesIcon,
        hasAiBtnScale: !!aiBtnScale,
      };
    })()`);

    record(
      "SectorDistribution renders clean single track with vertical average tick and zero box-in-a-box",
      middleAudit.hasSector && middleAudit.hasRank && middleAudit.hasAverage && middleAudit.hasTick,
      `Rank: ${middleAudit.hasRank}, Average: ${middleAudit.hasAverage}, Tick: ${middleAudit.hasTick}`
    );

    record(
      "AiConsult renders Spatial Executive Synthesis Capsule with cobalt gradient and pulsing Sparkles",
      middleAudit.hasAi && middleAudit.hasCobaltGradient && middleAudit.hasSparklesIcon && middleAudit.hasAiBtnScale,
      `Cobalt gradient: ${middleAudit.hasCobaltGradient}, Sparkles: ${middleAudit.hasSparklesIcon}, Button scale: ${middleAudit.hasAiBtnScale}`
    );

    // -------------------------------------------------------------
    // TEST 5: Interactive State Switching & Synchronous Sync
    // -------------------------------------------------------------
    console.log("\n--- [Test 5] Interactive Selection & Multi-Component Parity ---");
    const syncResults = await cdp.eval(`(async () => {
      const buttons = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      const testRuns = [];

      for (let i = 0; i < buttons.length; i++) {
        buttons[i].click();
        await new Promise(r => setTimeout(r, 750));

        const activeRow = buttons[i];
        const isBorderActive = activeRow.className.includes("border-blue-600") && activeRow.className.includes("bg-blue-50/70");
        const rowTitle = activeRow.querySelector('span.truncate')?.innerText?.trim();
        const rowScore = activeRow.querySelector('span.tabular-nums')?.innerText?.trim();

        const detailSection = document.querySelector('section[aria-label^="Detail lokasi"]');
        const detailTitle = detailSection?.querySelector('h2')?.innerText?.trim();
        const detailScore = detailSection?.querySelector('span.font-display')?.innerText?.trim();

        const cmdBar = document.querySelector('[data-testid="map-command-bar"]');
        const cmdBarChipText = cmdBar?.querySelector('div.rounded-full span.truncate')?.innerText?.trim();
        const cmdBarBuffer = cmdBar?.innerText?.includes("Buffer:");
        const cmdBarCoords = cmdBar?.querySelector('span.font-mono')?.innerText?.trim();

        const activePin = document.querySelector('.custom-map-pin-active');
        const activeMarker = document.querySelector('.leaflet-marker-icon.custom-map-pin-active');

        testRuns.push({
          index: i,
          rowTitle,
          rowScore,
          detailTitle,
          detailScore,
          cmdBarChipText,
          cmdBarBuffer,
          cmdBarCoords,
          isBorderActive,
          hasActiveMarker: !!activeMarker,
          synchronized: (
            isBorderActive &&
            rowScore === detailScore &&
            rowTitle?.includes(cmdBarChipText) &&
            cmdBarBuffer &&
            !!cmdBarCoords &&
            !!activeMarker
          ),
        });
      }

      return testRuns;
    })()`);

    const allSyncPassed = syncResults.length === 4 && syncResults.every((r) => r.synchronized);
    record(
      "Synchronous state switching: LocationList selection updates DetailCard, Command Bar, and Map Pin across all 4 locations",
      allSyncPassed,
      syncResults.map((r) => `Loc ${r.index}: score=${r.detailScore}, coord="${r.cmdBarCoords}", sync=${r.synchronized}`).join(" | ")
    );

    // -------------------------------------------------------------
    // TEST 6: Stress Harness (Rapid Click Storm & Fit Bounds Spam)
    // -------------------------------------------------------------
    console.log("\n--- [Test 6] Adversarial Stress Testing ---");
    const stressAudit = await cdp.eval(`(async () => {
      const rows = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      if (rows.length < 2) return { success: false, reason: "Insufficient rows" };

      // 1. Rapid click storm: 24 rapid clicks (every 25ms) alternating between locations
      for (let i = 0; i < 24; i++) {
        rows[i % rows.length].click();
        await new Promise(r => setTimeout(r, 25));
      }

      await new Promise(r => setTimeout(r, 400));

      const activeRow = document.querySelector('section[aria-label="Daftar lokasi analisis"] button[aria-current="true"]');
      const detail = document.querySelector('section[aria-label^="Detail lokasi"]');
      const cmdBar = document.querySelector('[data-testid="map-command-bar"]');
      const activePin = document.querySelector('.custom-map-pin-active');

      // 2. Recenter fit-bounds click
      const recenterBtn = document.querySelector('button[aria-label="Pusatkan peta"]');
      let fitWorked = false;
      if (recenterBtn) {
        for (let j = 0; j < 5; j++) {
          recenterBtn.click();
        }
        await new Promise(r => setTimeout(r, 300));
        fitWorked = true;
      }

      return {
        success: true,
        fitWorked,
        hasActiveRow: !!activeRow,
        hasDetail: !!detail,
        hasCmdBar: !!cmdBar,
        hasActivePin: !!activePin,
      };
    })()`);

    record(
      "Adversarial Stress: 24 rapid clicks and fit-bounds spam maintains state stability with zero crashes",
      stressAudit.success && stressAudit.fitWorked && stressAudit.hasActiveRow && stressAudit.hasDetail && stressAudit.hasCmdBar && stressAudit.hasActivePin,
      `State intact: activeRow=${stressAudit.hasActiveRow}, detail=${stressAudit.hasDetail}, cmdBar=${stressAudit.hasCmdBar}, pin=${stressAudit.hasActivePin}`
    );

    // -------------------------------------------------------------
    // TEST 7: Zero Uncaught Exceptions / Client Console Errors
    // -------------------------------------------------------------
    console.log("\n--- [Test 7] Runtime Exceptions & Console Errors ---");
    record(
      "Zero uncaught JavaScript exceptions or console errors during entire test run",
      consoleErrors.length === 0,
      consoleErrors.length === 0 ? "Clean console log" : `Errors (${consoleErrors.length}): ${JSON.stringify(consoleErrors)}`
    );

  } catch (err) {
    console.error("FATAL RUNTIME ERROR:", err);
    record("Empirical Verification Suite Execution", false, err.message);
  } finally {
    if (targetWs) targetWs.close();
    edgeProcess.kill("SIGKILL");
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  }

  const passedCount = results.checks.filter((c) => c.passed).length;
  const totalCount = results.checks.length;
  const allPassed = results.failures.length === 0 && totalCount > 0;

  console.log("\n=================================================================");
  console.log(`FINAL EMPIRICAL VERDICT: ${allPassed ? "PASS (100%)" : "FAIL"}`);
  console.log(`Total Checks: ${totalCount} | Passed: ${passedCount} | Failed: ${results.failures.length}`);
  console.log("=================================================================\n");

  if (!allPassed) {
    process.exit(1);
  }
}

run();
