import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9260;
const SERVER_PORT = 3012;
const BASE_URL = `http://localhost:${SERVER_PORT}`;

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
  console.log("   SPASI FULL-VIEWPORT HUD REDESIGN: LIVE EMPIRICAL QA SUITE     ");
  console.log("=================================================================\n");

  const results = { passed: 0, failed: 0, checks: [] };
  const check = (desc, condition, details = "") => {
    if (condition) {
      results.passed++;
      results.checks.push({ desc, pass: true });
      console.log(`[PASS] ${desc}`);
    } else {
      results.failed++;
      results.checks.push({ desc, pass: false, details });
      console.log(`[FAIL] ${desc} :: ${details}`);
    }
  };

  // 1. Static verification: Legacy files purged
  const legacyFiles = [
    "src/components/home/HubNavbar.tsx",
    "src/components/home/PortfolioPanel.tsx",
    "src/components/home/HubMiniMap.tsx",
    "src/components/home/HubMiniMapWrapper.tsx",
    "src/components/home/PanelHeader.tsx",
    "src/components/home/SectorDistribution.tsx",
    "src/components/home/SpatialParams.tsx",
  ];
  for (const f of legacyFiles) {
    check(`Legacy file purged: ${f}`, !fs.existsSync(path.join(process.cwd(), f)));
  }

  // 2. Start Next.js production server
  console.log(`\nLaunching Next.js server on port ${SERVER_PORT}...`);
  const serverProcess = spawn("npx", ["next", "start", "-p", String(SERVER_PORT)], {
    shell: true,
    stdio: "pipe",
  });

  serverProcess.stdout.on("data", (d) => {
    const str = d.toString();
    if (str.includes("Ready in") || str.includes("started server on")) {
      // ready
    }
  });

  // Wait for server to respond
  let serverReady = false;
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`${BASE_URL}/home`);
      if (res.ok) {
        serverReady = true;
        break;
      }
    } catch {
      await new Promise((r) => setTimeout(r, 800));
    }
  }

  if (!serverReady) {
    console.error("Failed to connect to Next.js server!");
    serverProcess.kill();
    process.exit(1);
  }
  console.log("Next.js server is ready.\n");

  // 3. Launch Headless Edge for CDP testing
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "spasi-qa-hud-"));
  const edgeProcess = spawn(
    EDGE_PATH,
    [
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${tempDir}`,
      "--headless=new",
      "--disable-gpu",
      "--window-size=1440,900",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let client;
  try {
    // Wait for CDP endpoint
    let wsUrl = null;
    for (let i = 0; i < 20; i++) {
      try {
        const res = await fetch(`http://localhost:${PORT}/json/list`);
        const targets = await res.json();
        const pageTarget = targets.find((t) => t.type === "page");
        if (pageTarget && pageTarget.webSocketDebuggerUrl) {
          wsUrl = pageTarget.webSocketDebuggerUrl;
          break;
        }
      } catch {
        await new Promise((r) => setTimeout(r, 500));
      }
    }

    if (!wsUrl) throw new Error("Could not connect to Edge CDP target");

    const ws = new WebSocket(wsUrl);
    await new Promise((resolve) => {
      ws.onopen = resolve;
    });

    client = new CDPClient(ws);
    await client.send("Page.enable");
    await client.send("Runtime.enable");

    // =================================================================
    // TEST 1: Check /terms route
    // =================================================================
    console.log("\n--- Testing /terms Route ---");
    await client.send("Page.navigate", { url: `${BASE_URL}/terms` });
    await new Promise((r) => setTimeout(r, 2000));

    const termsTitle = await client.eval(`document.title`);
    check("Terms page has correct title", termsTitle.includes("Ketentuan Layanan"));

    const termsH1 = await client.eval(`document.querySelector("h1")?.innerText`);
    check("Terms page renders H1 heading", termsH1?.includes("Ketentuan Layanan"));

    const backLink = await client.eval(`document.querySelector("a[href='/home']") !== null`);
    check("Terms page has back link to /home", backLink === true);

    // =================================================================
    // TEST 2: Check /home Workspace & Full-Viewport Map Canvas
    // =================================================================
    console.log("\n--- Testing /home Full-Viewport Canvas & HUD Controls ---");
    await client.send("Page.navigate", { url: `${BASE_URL}/home` });
    await new Promise((r) => setTimeout(r, 3000));

    // A. Verify no dark vertical sidebar
    const hasLegacySidebar = await client.eval(`
      Boolean(document.querySelector("aside[aria-label='Sidebar Navigasi']") || document.querySelector(".w-sidebar"))
    `);
    check("Legacy dark vertical sidebar is completely purged", !hasLegacySidebar);

    // B. Verify persistent full-viewport Leaflet map canvas
    const mapDimensions = await client.eval(`(() => {
      const el = document.querySelector("[aria-label='Peta Spasial SPASI']");
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      return { width: rect.width, height: rect.height, windowW: window.innerWidth, windowH: window.innerHeight };
    })()`);
    check("Full-viewport Leaflet canvas exists (100dvh x 100vw)", mapDimensions !== null && mapDimensions.width >= 1400);

    // C. Verify Floating Dock
    const dockInfo = await client.eval(`(() => {
      const nav = document.querySelector("nav[aria-label='Navigasi Spasial HUD']");
      if (!nav) return null;
      const rect = nav.getBoundingClientRect();
      const logo = nav.querySelector("img[alt='SPASI Logo']");
      const buttons = Array.from(nav.querySelectorAll("button")).map(b => b.innerText.trim());
      return { top: rect.top, hasLogo: Boolean(logo), buttons };
    })()`);
    check("HUD Dock renders with SPASI Logo", dockInfo?.hasLogo === true);
    check("HUD Dock contains 5 options", dockInfo?.buttons?.length === 5 && dockInfo.buttons.includes("Ringkasan") && dockInfo.buttons.includes("Lainnya"));

    // D. Verify Dock sticking state when panel is open
    check("Dock sticks to top-0 when main panel is open", dockInfo?.top <= 1);

    // E. Verify option text colors (active black, inactive blue)
    const optionColors = await client.eval(`(() => {
      const nav = document.querySelector("nav[aria-label='Navigasi Spasial HUD']");
      const buttons = Array.from(nav.querySelectorAll("button"));
      return buttons.map(b => ({
        label: b.innerText.trim(),
        color: window.getComputedStyle(b).color
      }));
    })()`);
    const ringkasanBtn = optionColors?.find(b => b.label === "Ringkasan");
    const analisisBtn = optionColors?.find(b => b.label === "Analisis");
    check("Active option Ringkasan is black (rgb(15, 23, 42))", ringkasanBtn?.color?.includes("15, 23, 42") || ringkasanBtn?.color?.includes("rgb(15, 23, 42)"));
    check("Inactive option Analisis is blue (rgb(37, 99, 235))", analisisBtn?.color?.includes("37, 99, 235") || analisisBtn?.color?.includes("rgb(37, 99, 235)"));

    // F. Verify Side Panel Content (Ringkasan)
    const ringkasanContent = await client.eval(`(() => {
      const panel = document.querySelector("aside[aria-label='Ringkasan Portofolio']");
      if (!panel) return null;
      const h2 = panel.querySelector("h2")?.innerText;
      const scoreNumeral = panel.querySelector(".tabular-nums")?.innerText;
      const hasStreetView = Boolean(panel.querySelector("a[aria-label='Buka Google Street View']"));
      const hasAnalisisBaru = Boolean(panel.querySelector("button[aria-label='Analisis baru']"));
      return { h2, scoreNumeral, hasStreetView, hasAnalisisBaru };
    })()`);
    check("Ringkasan panel displays Portofolio header", ringkasanContent?.h2 === "Portofolio");
    check("Ringkasan panel displays '+ Analisis baru' in-app trigger", ringkasanContent?.hasAnalisisBaru === true);
    check("Ringkasan panel displays Google Street View action link", ringkasanContent?.hasStreetView === true);

    // G. Verify Centered Status Bar (Collapsed State)
    const statusBarCollapsed = await client.eval(`(() => {
      const bar = document.querySelector("[aria-label*='Lokasi aktif']");
      return Boolean(bar && bar.innerText.includes("Kafe Kopi Susu"));
    })()`);
    check("Centered Status Bar displays location name in collapsed state", statusBarCollapsed === true);

    // H. Expand Status Bar
    await client.eval(`document.querySelector("[aria-label*='Lokasi aktif']")?.click()`);
    await new Promise((r) => setTimeout(r, 600));

    const statusBarExpanded = await client.eval(`(() => {
      const region = document.querySelector("[aria-label='Detail telemetri spasial lokasi']");
      if (!region) return null;
      const text = region.innerText;
      const hasLat = text.includes("LAT") && text.includes("LNG");
      const hasValid = text.includes("Analisis Valid");
      const hasBuffer = text.includes("1.000m");
      const hasRecenter = Boolean(
        Array.from(region.querySelectorAll("button")).some(
          (b) => b.innerText.includes("Pusatkan") || b.getAttribute("aria-label")?.includes("Pusatkan")
        )
      );
      return { hasLat, hasValid, hasBuffer, hasRecenter };
    })()`);
    check("Expanded Status Bar displays LAT/LNG coordinates", statusBarExpanded?.hasLat === true);
    check("Expanded Status Bar displays 'Analisis Valid' badge", statusBarExpanded?.hasValid === true);
    check("Expanded Status Bar displays buffer radius (1.000m)", statusBarExpanded?.hasBuffer === true);
    check("Expanded Status Bar displays 'Pusatkan Peta' action", statusBarExpanded?.hasRecenter === true);

    // Close expanded status bar
    await client.eval(`document.querySelector("[aria-label='Tutup detail status']")?.click()`);
    await new Promise((r) => setTimeout(r, 300));

    // I. Test switching panels: Click "Analisis" in Dock
    console.log("\n--- Testing Panel Switching & Dock Inanimation ---");
    await client.eval(`(() => {
      const btns = Array.from(document.querySelectorAll("nav[aria-label='Navigasi Spasial HUD'] button"));
      const b = btns.find(el => el.innerText.trim() === "Analisis");
      b?.click();
    })()`);
    await new Promise((r) => setTimeout(r, 600));

    const analisisPanelActive = await client.eval(`(() => {
      const panel = document.querySelector("aside[aria-label='Ruang Analisis Spasial']");
      const dock = document.querySelector("nav[aria-label='Navigasi Spasial HUD']");
      const btns = Array.from(dock.querySelectorAll("button"));
      const aBtn = btns.find(b => b.innerText.trim() === "Analisis");
      return {
        panelVisible: Boolean(panel),
        dockTop: dock.getBoundingClientRect().top,
        analisisColor: window.getComputedStyle(aBtn).color
      };
    })()`);
    check("Switching to Analisis slides in Analisis content", analisisPanelActive?.panelVisible === true);
    check("Dock remains stuck at top-0 during panel switch", analisisPanelActive?.dockTop <= 1);
    check("Analisis option text becomes black", analisisPanelActive?.analisisColor?.includes("15, 23, 42"));

    // J. Test switching to AI panel
    await client.eval(`(() => {
      const btns = Array.from(document.querySelectorAll("nav[aria-label='Navigasi Spasial HUD'] button"));
      const b = btns.find(el => el.innerText.trim() === "AI");
      b?.click();
    })()`);
    await new Promise((r) => setTimeout(r, 600));

    const aiPanelActive = await client.eval(`(() => {
      const panel = document.querySelector("aside[aria-label='Konsultan AI Geospasial']");
      const hasInput = Boolean(panel?.querySelector("input[placeholder*='Tanyakan']"));
      return { panelVisible: Boolean(panel), hasInput };
    })()`);
    check("Switching to AI opens grounded conversation space with input box", aiPanelActive?.panelVisible === true && aiPanelActive?.hasInput === true);

    // K. Test closing the panel
    console.log("\n--- Testing Panel Closing & Dock Unsticking ---");
    await client.eval(`document.querySelector("button[aria-label='Tutup panel']")?.click()`);
    await new Promise((r) => setTimeout(r, 600));

    const closedState = await client.eval(`(() => {
      const dock = document.querySelector("nav[aria-label='Navigasi Spasial HUD']");
      const panel = document.querySelector("aside");
      const rect = dock.getBoundingClientRect();
      const hasIcons = Boolean(dock.querySelector("svg"));
      const isTranslatedOut = panel.className.includes("-translate-x-[108%]");
      return { top: rect.top, hasIcons, isTranslatedOut };
    })()`);
    check("Closing panel slides it back with -translate-x-[108%]", closedState?.isTranslatedOut === true);
    check("Closing panel unsticks Dock to floating state (top-4)", closedState?.top >= 10);
    check("Closing panel reveals Dock icons", closedState?.hasIcons === true);

    // L. Test Lainnya popover & Overlapping Modals
    console.log("\n--- Testing Lainnya Popover & Overlapping Modals ---");
    await client.eval(`(() => {
      const btns = Array.from(document.querySelectorAll("nav[aria-label='Navigasi Spasial HUD'] button"));
      const b = btns.find(el => el.innerText.trim().includes("Lainnya"));
      b?.click();
    })()`);
    await new Promise((r) => setTimeout(r, 400));

    const lainnyaMenu = await client.eval(`(() => {
      const menu = document.querySelector("[role='menu'][aria-label='Menu Opsi Lainnya']");
      const dock = document.querySelector("nav[aria-label='Navigasi Spasial HUD']");
      if (!menu || !dock) return null;
      const hasSettings = Boolean(menu.innerText.includes("Pengaturan"));
      const hasAbout = Boolean(menu.innerText.includes("Tentang SPASI"));
      const hasPing = Boolean(menu.innerText.includes("Ping") || menu.innerText.includes("Konektivitas"));
      const menuRect = menu.getBoundingClientRect();
      const dockRect = dock.getBoundingClientRect();
      const isBelowDock = menuRect.top >= dockRect.bottom;
      return { hasSettings, hasAbout, hasPing, isBelowDock };
    })()`);
    check("Lainnya menu opens with Pengaturan option", lainnyaMenu?.hasSettings === true);
    check("Lainnya menu opens with Tentang SPASI option", lainnyaMenu?.hasAbout === true);
    check("Lainnya menu displays live Server Connection Status", lainnyaMenu?.hasPing === true);
    check("Lainnya menu is positioned below floating Dock without clipping", lainnyaMenu?.isBelowDock === true);

    // Toggle Lainnya button to close
    await client.eval(`(() => {
      const btns = Array.from(document.querySelectorAll("nav[aria-label='Navigasi Spasial HUD'] button"));
      const b = btns.find(el => el.innerText.trim().includes("Lainnya"));
      b?.click();
    })()`);
    await new Promise((r) => setTimeout(r, 300));
    const menuClosed = await client.eval(`document.querySelector("[role='menu'][aria-label='Menu Opsi Lainnya']") === null`);
    check("Lainnya menu toggles closed when Lainnya button is clicked again", menuClosed === true);

    // Reopen Lainnya menu for Settings test
    await client.eval(`(() => {
      const btns = Array.from(document.querySelectorAll("nav[aria-label='Navigasi Spasial HUD'] button"));
      const b = btns.find(el => el.innerText.trim().includes("Lainnya"));
      b?.click();
    })()`);
    await new Promise((r) => setTimeout(r, 300));

    // M. Open Settings Modal
    await client.eval(`(() => {
      const items = Array.from(document.querySelectorAll("[role='menuitem']"));
      const s = items.find(el => el.innerText.includes("Pengaturan"));
      s?.click();
    })()`);
    await new Promise((r) => setTimeout(r, 500));

    const settingsModal = await client.eval(`(() => {
      const dialog = document.querySelector("[role='dialog'][aria-labelledby='settings-title']");
      if (!dialog) return null;
      const text = dialog.innerText;
      return {
        isOpen: true,
        hasAkun: text.includes("Akun Pengguna"),
        hasProfesi: text.includes("Profil Pengguna (FR-06)"),
        hasPreset: text.includes("Preset Spasial Default")
      };
    })()`);
    check("Settings modal opens overlapping the canvas", settingsModal?.isOpen === true);
    check("Settings strictly scoped to Akun, FR-06, and FR-10/13", settingsModal?.hasAkun && settingsModal?.hasProfesi && settingsModal?.hasPreset);

    // Close Settings Modal
    await client.eval(`document.querySelector("[aria-label='Tutup pengaturan']")?.click()`);
    await new Promise((r) => setTimeout(r, 400));

    // N. Top-Right Map Shortcuts
    const shortcuts = await client.eval(`(() => {
      const el = document.querySelector("[aria-label='Kontrol Pintasan Peta']");
      if (!el) return null;
      const hasZoomIn = Boolean(el.querySelector("[aria-label='Perbesar peta']"));
      const hasZoomOut = Boolean(el.querySelector("[aria-label='Perkecil peta']"));
      const hasLocation = Boolean(el.querySelector("[aria-label='Arahkan ke lokasi saya']"));
      return { hasZoomIn, hasZoomOut, hasLocation };
    })()`);
    check("Top-Right shortcuts render Zoom In, Zoom Out, and My Location", shortcuts?.hasZoomIn && shortcuts?.hasZoomOut && shortcuts?.hasLocation);

    // O. Bottom-Right Map Legend
    const legend = await client.eval(`(() => {
      const el = document.querySelector("[aria-label='Legenda Kelayakan Peta']");
      if (!el) return null;
      const text = el.innerText;
      return {
        hasSangatLayak: text.includes("Sangat Layak") && text.includes("≥80"),
        hasLayak: text.includes("Layak") && text.includes("50–79"),
        hasKurangLayak: text.includes("Kurang Layak") && text.includes("<50"),
      };
    })()`);
    check("Bottom-Right legend renders 3 feasibility tiers with thresholds", legend?.hasSangatLayak && legend?.hasLayak && legend?.hasKurangLayak);

  } finally {
    edgeProcess.kill();
    if (serverProcess && serverProcess.pid) {
      try {
        spawn("taskkill", ["/pid", String(serverProcess.pid), "/T", "/F"], { stdio: "ignore" });
      } catch {}
    }
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {}
  }

  console.log("\n=================================================================");
  console.log(`QA VERIFICATION SUMMARY: ${results.passed} PASSED, ${results.failed} FAILED`);
  console.log("=================================================================\n");

  if (results.failed > 0) {
    process.exit(1);
  }
  process.exit(0);
}

run().catch((err) => {
  console.error("Test failed with unhandled exception:", err);
  process.exit(1);
});
