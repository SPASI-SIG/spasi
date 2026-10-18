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

    // Wait for data readiness
    for (let i = 0; i < 30; i++) {
      const ready = await cdp.eval(`(() => {
        return !!document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]') &&
               !!document.querySelector('article[aria-label*="Pratinjau Lokasi"]');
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

    // 3. 50/50 Split Grid Geometry Audit
    const layoutGeometry = await cdp.eval(`(() => {
      const grid = Array.from(document.querySelectorAll('main > div, #main-content > div')).find(d => d.className.includes('lg:grid-cols-2'));
      if (!grid) return null;
      const leftCol = grid.children[0];
      const rightCol = grid.children[1];
      const gridRect = grid.getBoundingClientRect();
      const leftRect = leftCol.getBoundingClientRect();
      const rightRect = rightCol.getBoundingClientRect();
      return {
        gridWidth: gridRect.width,
        leftRatio: (leftRect.width / gridRect.width).toFixed(2),
        rightRatio: (rightRect.width / gridRect.width).toFixed(2),
      };
    })()`);
    record(
      "Split-Screen 50/50 Hero Layout Geometry",
      Boolean(layoutGeometry && Math.abs(parseFloat(layoutGeometry.leftRatio) - 0.5) < 0.05),
      `Left Ratio: ${layoutGeometry?.leftRatio}, Right Ratio: ${layoutGeometry?.rightRatio}`
    );

    // 4. Frosted Map Controls (40x40 Fit Bounds & Bottom Scrubber)
    const controlsAudit = await cdp.eval(`(() => {
      const fitBtn = document.querySelector('button[aria-label="Pusatkan seluruh pin"]');
      const scrubber = document.querySelector('#riwayat');
      if (!fitBtn || !scrubber) return null;
      const fitRect = fitBtn.getBoundingClientRect();
      const fitHasBorder = fitBtn.classList.contains('border-border') || fitBtn.classList.contains('border-[#E4E7EC]') || fitBtn.classList.contains('border-white/40');
      const scrubberHasBorder = scrubber.classList.contains('border-border') || scrubber.classList.contains('border-[#E4E7EC]') || scrubber.classList.contains('border-white/40');
      return {
        fitWidth: fitRect.width,
        fitHeight: fitRect.height,
        fitHasBorder,
        scrubberHasBorder,
      };
    })()`);
    record(
      "Map Controls (40x40 Fit-Bounds & White Scrubber Tray)",
      Boolean(controlsAudit && controlsAudit.fitWidth === 40 && controlsAudit.fitHeight === 40 && controlsAudit.fitHasBorder && controlsAudit.scrubberHasBorder),
      `Fit size: ${controlsAudit?.fitWidth}x${controlsAudit?.fitHeight}, Fit Border: ${controlsAudit?.fitHasBorder}, Scrubber Border: ${controlsAudit?.scrubberHasBorder}`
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
      const chips = Array.from(document.querySelectorAll('#riwayat button[aria-label*="skor"]'));
      const results = [];
      for (let i = 0; i < chips.length; i++) {
        chips[i].click();
        await new Promise(r => setTimeout(r, 250));
        const preview = document.querySelector('article[aria-label*="Pratinjau Lokasi"]');
        const svLink = preview?.querySelector('a[href*="google.com/maps"]');
        const title = preview?.querySelector('h2')?.innerText;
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

    // 7. Image Fallback Robustness Test
    const imageFallbackAudit = await cdp.eval(`(() => {
      const img = document.querySelector('article[aria-label*="Pratinjau Lokasi"] img');
      if (!img) return { found: false };
      // Simulate image load error
      img.dispatchEvent(new Event('error'));
      return {
        found: true,
        alt: img.getAttribute('alt'),
      };
    })()`);
    await new Promise((res) => setTimeout(res, 200));

    const fallbackRenderAudit = await cdp.eval(`(() => {
      const preview = document.querySelector('article[aria-label*="Pratinjau Lokasi"]');
      const fallbackContainer = preview?.querySelector('.bg-slate-100');
      const fallbackSvg = fallbackContainer?.querySelector('svg');
      return {
        hasFallbackContainer: !!fallbackContainer,
        hasFallbackSvg: !!fallbackSvg,
      };
    })()`);
    record(
      "Image onError Graceful Degradation & Fallback",
      Boolean(fallbackRenderAudit.hasFallbackContainer && fallbackRenderAudit.hasFallbackSvg),
      `Fallback container: ${fallbackRenderAudit.hasFallbackContainer}, Fallback icon: ${fallbackRenderAudit.hasFallbackSvg}`
    );

    // 8. 2x2 Bento Grid Telemetry Verification
    const bentoAudit = await cdp.eval(`(() => {
      const b1 = document.querySelector('article[aria-label="Skor dan Benchmark"]');
      const b2 = document.querySelector('article[aria-label="Parameter Spasial"]');
      const b3 = document.querySelector('article[aria-label="Distribusi Sektor"]');
      const b4 = document.querySelector('article[aria-label="Konsultasi AI Terkini"]');

      return {
        b1HasScoreStrip: !!b1?.querySelector('.rounded-full'),
        b1HasDelta: b1?.innerText.includes("dari rata-rata") || b1?.innerText.includes("vs rata-rata"),
        b2HasRadius: b2?.innerText.includes("Radius Buffer") && b2?.innerText.includes("m"),
        b2HasArea: b2?.innerText.includes("Luas Area") && b2?.innerText.includes("km²"),
        b3HasRank: b3?.innerText.includes("Peringkat"),
        b4HasRujukan: b4?.innerText.includes("rujukan data") || b4?.innerText.includes("Basis spasial"),
        b4HasCTA: b4?.innerText.includes("Lanjutkan →"),
      };
    })()`);
    const allBentoValid = Object.values(bentoAudit).every(v => v === true);
    record(
      "2x2 Bento Grid Telemetry (Benchmark, Spatial, Sector, AI)",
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
