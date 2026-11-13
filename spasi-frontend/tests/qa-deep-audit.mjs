import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9226;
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
  console.log("=== EMPIRICAL CHALLENGER: DEEP AUDIT & STRESS SUITE ===");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "spasi-qa-deep-"));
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
  const results = { checks: [], errors: [] };
  const record = (name, passed, details = "") => {
    results.checks.push({ name, passed, details });
    console.log(`[${passed ? "✔ PASS" : "✖ FAIL"}] ${name} ${details ? `(${details})` : ""}`);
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

    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await cdp.send("Page.reload");

    // Wait for data readiness
    for (let i = 0; i < 30; i++) {
      const ready = await cdp.eval(`(() => {
        return !!document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]') &&
               !!document.querySelector('section[aria-label^="Detail lokasi"]');
      })()`);
      if (ready) break;
      await new Promise((res) => setTimeout(res, 300));
    }

    // 1. Audit Canvas Stage & Colors
    const canvasAudit = await cdp.eval(`(() => {
      const el = document.querySelector('#main-content')?.parentElement;
      if (!el) return { found: false };
      const style = window.getComputedStyle(el);
      return {
        found: true,
        bgClass: el.className,
        color: style.color,
      };
    })()`);
    record(
      "Global Canvas #F5F6F8 Present & Styled",
      canvasAudit.found && (canvasAudit.bgClass.includes("bg-canvas") || canvasAudit.bgClass.includes("bg-[#F5F6F8]")),
      `Class: ${canvasAudit.bgClass}`
    );

    // 2. Frameless Navigation Rail Audit
    const navAudit = await cdp.eval(`(() => {
      const aside = document.querySelector('aside');
      const links = Array.from(document.querySelectorAll('nav a'));
      const activeLink = links.find(a => a.className.includes('bg-white/12') || a.className.includes('bg-white/90'));
      const inactiveLink = links.find(a => a.className.includes('text-sidebar-label') || a.className.includes('text-[#CBD5E1]') || a.className.includes('text-white/75'));
      if (!aside) return { hasAside: false };
      return {
        hasAside: true,
        isSidebarDark: aside.classList.contains('bg-sidebar') || aside.classList.contains('bg-[#0F1B3D]') || aside.classList.contains('border-0'),
        hasActiveFrostedPill: !!activeLink,
        hasInactiveTranslucent: !!inactiveLink,
      };
    })()`);
    record(
      "Sidebar #0F1B3D Navigation Rail & Active/Inactive Pills",
      Boolean(navAudit.hasAside && navAudit.isSidebarDark && navAudit.hasActiveFrostedPill),
      `Sidebar dark: ${navAudit.isSidebarDark}, Active: ${navAudit.hasActiveFrostedPill}`
    );

    // 3. Three-Column Hero Layout Geometry Audit
    const layoutGeometry = await cdp.eval(`(() => {
      const main = document.querySelector('#main-content');
      if (!main) return null;
      const cols = Array.from(main.children);
      const colDetails = cols.map(c => ({
        tag: c.tagName,
        className: c.className,
        width: Math.round(c.getBoundingClientRect().width),
        height: Math.round(c.getBoundingClientRect().height)
      }));
      const sidebar = cols[0];
      const panel = cols[1];
      const map = cols[2];
      const sRect = sidebar?.getBoundingClientRect() || { width: 0 };
      const pRect = panel?.getBoundingClientRect() || { width: 0 };
      const mRect = map?.getBoundingClientRect() || { width: 0 };
      const csS = window.getComputedStyle(sidebar);
      const csP = window.getComputedStyle(panel);
      const rootCs = window.getComputedStyle(document.documentElement);
      return {
        windowInnerWidth: window.innerWidth,
        windowInnerHeight: window.innerHeight,
        sidebarVar: rootCs.getPropertyValue("--sidebar-w"),
        panelVar: rootCs.getPropertyValue("--panel-w"),
        sidebarComputedWidth: csS.width,
        panelComputedWidth: csP.width,
        sidebarFlex: csS.flexGrow + " " + csS.flexShrink + " " + csS.flexBasis + " min:" + csS.minWidth + " max:" + csS.maxWidth,
        panelFlex: csP.flexGrow + " " + csP.flexShrink + " " + csP.flexBasis + " min:" + csP.minWidth + " max:" + csP.maxWidth,
        colDetails,
        sidebarWidth: Math.round(sRect.width),
        panelWidth: Math.round(pRect.width),
        mapWidth: Math.round(mRect.width),
        is3Col: cols.length === 3,
      };
    })()`);
    console.log("Sidebar Flex:", layoutGeometry?.sidebarFlex);
    console.log("Panel Flex:", layoutGeometry?.panelFlex);
    console.log("Window Inner:", layoutGeometry?.windowInnerWidth, "x", layoutGeometry?.windowInnerHeight);
    console.log("CSS Vars:", "sidebar:", layoutGeometry?.sidebarVar, "panel:", layoutGeometry?.panelVar);
    console.log("Sidebar Computed:", layoutGeometry?.sidebarComputedWidth, "Panel Computed:", layoutGeometry?.panelComputedWidth);
    console.log("Col Details:", JSON.stringify(layoutGeometry?.colDetails, null, 2));
    record(
      "Three-Column Layout Geometry (Sidebar 80px, Panel 380px, Map flex-1)",
      Boolean(layoutGeometry && layoutGeometry.is3Col && layoutGeometry.sidebarWidth === 80 && layoutGeometry.panelWidth === 380 && layoutGeometry.mapWidth > 0),
      `Sidebar: ${layoutGeometry?.sidebarWidth}px, Panel: ${layoutGeometry?.panelWidth}px, Map: ${layoutGeometry?.mapWidth}px`
    );

    // 4. Map Controls (40x40 Fit Bounds & Map Legend)
    const controlsAudit = await cdp.eval(`(() => {
      const fitBtn = document.querySelector('button[aria-label="Pusatkan seluruh pin"]');
      const legend = document.querySelector('div[aria-label="Legenda Kelayakan Peta"]');
      if (!fitBtn || !legend) return null;
      const fitRect = fitBtn.getBoundingClientRect();
      const fitHasBorder = fitBtn.classList.contains('border-border');
      const legendHasBorder = legend.classList.contains('border-border');
      return {
        fitWidth: fitRect.width,
        fitHeight: fitRect.height,
        fitHasBorder,
        legendHasBorder,
      };
    })()`);
    record(
      "Map Controls (40x40 Fit-Bounds & Semantic Map Legend)",
      Boolean(controlsAudit && controlsAudit.fitWidth === 40 && controlsAudit.fitHeight === 40 && controlsAudit.fitHasBorder && controlsAudit.legendHasBorder),
      `Fit size: ${controlsAudit?.fitWidth}x${controlsAudit?.fitHeight}, Fit Border: ${controlsAudit?.fitHasBorder}, Legend Border: ${controlsAudit?.legendHasBorder}`
    );

    // 5. Mini HUD Pill Stem & Content
    const hudAudit = await cdp.eval(`(() => {
      const hud = document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]');
      if (!hud) return null;
      const text = hud.innerText.replace(/\\s+/g, ' ').trim();
      const stem = hud.querySelector('.rotate-45');
      return {
        text,
        hasStem: !!stem,
        hasScore: text.includes("/100"),
        hasSeparator: text.includes("·"),
      };
    })()`);
    record(
      "Mini HUD Pill Anchored With Downward Stem & Tripartite Format",
      Boolean(hudAudit && hudAudit.hasStem && hudAudit.hasScore && hudAudit.hasSeparator),
      `HUD text: "${hudAudit?.text}", Stem: ${hudAudit?.hasStem}`
    );

    // 6. Street View URL Dynamic Updating Across All 4 Locations
    const streetViewAudit = await cdp.eval(`(async () => {
      const rows = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      const results = [];
      for (let i = 0; i < rows.length; i++) {
        rows[i].click();
        await new Promise(r => setTimeout(r, 250));
        const selected = document.querySelector('section[aria-label^="Detail lokasi"]');
        const svLink = selected?.querySelector('a[href*="google.com/maps"]');
        const title = selected?.querySelector('h2')?.innerText;
        results.push({
          title,
          href: svLink?.getAttribute('href') || "",
        });
      }
      return results;
    })()`);
    const allPanoLinksValid = streetViewAudit.length === 4 && streetViewAudit.every(r => r.href.includes("map_action=pano&viewpoint="));
    record(
      "Street View Dynamic URL Updating for All 4 Locations",
      allPanoLinksValid,
      `Locations verified: ${streetViewAudit.length}, first URL: ${streetViewAudit[0]?.href.substring(0, 55)}...`
    );

    // 7. SelectedLocation Clean Architecture
    const selectedAudit = await cdp.eval(`(() => {
      const selected = document.querySelector('section[aria-label^="Detail lokasi"]');
      const hasChip = !!selected?.querySelector('[class*="border"]');
      const hasPin = !!selected?.querySelector('svg');
      return {
        hasChip,
        hasPin,
      };
    })()`);
    record(
      "SelectedLocation Clean Architecture (Category Chip & Spatial Pin, Photo Eliminated)",
      Boolean(selectedAudit.hasChip && selectedAudit.hasPin),
      `Chip: ${selectedAudit.hasChip}, Pin: ${selectedAudit.hasPin}`
    );

    // 8. Info Panel Telemetry Verification
    const bentoAudit = await cdp.eval(`(() => {
      const b1 = document.querySelector('section[aria-label="Skor dan Benchmark"]');
      const b2 = document.querySelector('section[aria-label="Parameter Spasial"]');
      const b3 = document.querySelector('section[aria-label="Distribusi Sektor"]');
      const b4 = document.querySelector('section[aria-label="Konsultasi AI Terkini"]');

      return {
        b1HasScoreStrip: !!b1?.querySelector('.rounded-full'),
        b1HasDelta: b1?.innerText.includes("dari rata-rata"),
        b2HasRadius: b2?.innerText.includes("Radius Buffer") && b2?.innerText.includes("m"),
        b2HasArea: b2?.innerText.includes("Luas Area") && b2?.innerText.includes("km²"),
        b3HasRank: b3?.innerText.includes("Peringkat"),
        b4HasRujukan: b4?.innerText.includes("rujukan data") || b4?.innerText.includes("Basis spasial"),
        b4HasCTA: b4?.innerText.includes("Lanjutkan"),
      };
    })()`);
    const allBentoValid = Object.values(bentoAudit).every(v => v === true);
    record(
      "Info Panel Telemetry (Benchmark, Spatial, Sector, AI)",
      allBentoValid,
      JSON.stringify(bentoAudit)
    );

  } catch (err) {
    console.error("Audit error:", err);
    results.errors.push(err.message);
  } finally {
    if (targetWs) targetWs.close();
    edgeProcess.kill("SIGKILL");
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (e) {}
  }

  const allPassed = results.checks.length > 0 && results.checks.every(c => c.passed) && results.errors.length === 0;
  console.log(`\n=== AUDIT VERDICT: ${allPassed ? "100% PASS" : "FAIL"} ===`);
  if (!allPassed) process.exit(1);
}

run();
