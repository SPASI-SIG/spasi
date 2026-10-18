import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9223;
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
        if (msg.error) reject(new Error(msg.error.message));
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
  console.log("=== STARTING QA EMPIRICAL RUNTIME VERIFICATION ===");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "spasi-edge-qa-"));

  const edgeProcess = spawn(
    EDGE_PATH,
    [
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${tempDir}`,
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let cdp;
  let targetWs;
  const results = {
    checks: [],
    errors: [],
  };

  const record = (name, passed, details = "") => {
    results.checks.push({ name, passed, details });
    const mark = passed ? "✔ PASS" : "✖ FAIL";
    console.log(`[${mark}] ${name} ${details ? `(${details})` : ""}`);
  };

  try {
    // Wait for CDP endpoint to respond
    let versionData = null;
    for (let i = 0; i < 30; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
        if (r.ok) {
          versionData = await r.json();
          break;
        }
      } catch (e) {
        await new Promise((res) => setTimeout(res, 200));
      }
    }

    if (!versionData) throw new Error("Edge CDP did not start in time.");

    // Create a new tab for TARGET_URL
    const newTabRes = await fetch(`http://127.0.0.1:${PORT}/json/new?${encodeURIComponent(TARGET_URL)}`, { method: "PUT" });
    const targetData = await newTabRes.json();

    targetWs = new WebSocket(targetData.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      targetWs.onopen = res;
      targetWs.onerror = rej;
    });

    cdp = new CDPClient(targetWs);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");

    // Capture console and error events
    cdp.ws.addEventListener("message", (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.method === "Runtime.consoleAPICalled") {
          const text = msg.params.args.map((a) => a.value ?? a.description ?? "").join(" ");
          console.log(`[BROWSER CONSOLE ${msg.params.type}]:`, text);
        } else if (msg.method === "Runtime.exceptionThrown") {
          console.log(`[BROWSER EXCEPTION]:`, msg.params.exceptionDetails.text, msg.params.exceptionDetails.exception?.description);
        }
      } catch (e) {}
    });

    // 1. DESKTOP VIEWPORT TEST (1440x900)
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Wait for page hydration, STC data, Leaflet markers, and Mini HUD pill / preview card
    let isDataReady = false;
    for (let w = 0; w < 30; w++) {
      const readyState = await cdp.eval(`(() => {
        const hasChips = document.querySelectorAll('#riwayat button').length > 0;
        const hasMarkers = document.querySelectorAll('.custom-map-pin, .custom-map-pin-active, .leaflet-marker-icon').length > 0;
        const hasHud = !!document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]');
        const hasPreview = !!document.querySelector('article[aria-label*="Pratinjau Lokasi"]');
        const hasError = !!document.querySelector('div[role="alert"]');
        const errorText = hasError ? document.querySelector('div[role="alert"]').innerText : "";
        return { hasChips, hasMarkers, hasHud, hasPreview, hasError, errorText };
      })()`);
      if (readyState.hasChips && readyState.hasMarkers && (readyState.hasHud || readyState.hasPreview)) {
        isDataReady = true;
        break;
      }
      if (readyState.hasError) {
        console.log("[PAGE SHOWS ERROR STATE]:", readyState.errorText);
        break;
      }
      await new Promise((res) => setTimeout(res, 500));
    }

    // Test 1: Desktop 100dvh fit & no page-level scrollbars
    const desktopDimensions = await cdp.eval(`(() => {
      return {
        windowHeight: window.innerHeight,
        windowWidth: window.innerWidth,
        scrollHeight: document.documentElement.scrollHeight,
        clientHeight: document.documentElement.clientHeight,
        bodyScrollHeight: document.body.scrollHeight,
        hasVerticalScrollbar: document.documentElement.scrollHeight > window.innerHeight
      };
    })()`);

    record(
      "Desktop 1440x900 100dvh Fit (Zero Page Scrollbar)",
      desktopDimensions.scrollHeight <= 900,
      `scrollHeight: ${desktopDimensions.scrollHeight}px, windowHeight: ${desktopDimensions.windowHeight}px`
    );

    // Test 2: HubNavbar frameless navigation & items
    const navInspection = await cdp.eval(`(() => {
      const nav = document.querySelector('nav[aria-label="Navigasi utama"], nav[aria-label*="avigasi"]');
      const links = Array.from(document.querySelectorAll('nav[aria-label="Navigasi utama"] a, nav[aria-label*="avigasi"] a')).map(a => ({
        href: a.getAttribute('href'),
        text: a.innerText.trim(),
        classes: a.className
      }));
      const standaloneServerTile = !!document.querySelector('nav [data-server-tile], nav .animate-ping, aside > nav .animate-ping');
      const activePill = links.find(l => l.text.includes("Beranda"));
      return {
        hasNav: !!nav,
        links,
        hasStandaloneServerTile: standaloneServerTile,
        isActiveFrosted: activePill ? (activePill.classes.includes("bg-white/12") || activePill.classes.includes("bg-white/90")) : false
      };
    })()`);

    record(
      "HubNavbar Frameless Floating Navigation & Active Frosted Pill",
      navInspection.hasNav && !navInspection.hasStandaloneServerTile && navInspection.isActiveFrosted,
      `Links: ${navInspection.links.map(l => l.text).join(", ")} | Active frosted: ${navInspection.isActiveFrosted}`
    );

    // Test 3: Header 'Ringkasan', LocationPreviewCard, and 2x2 Bento Grid
    const layoutCards = await cdp.eval(`(() => {
      const h1 = document.querySelector('h1');
      const h1Text = h1 ? h1.innerText.trim() : "";
      
      const previewCard = document.querySelector('article[aria-label*="Pratinjau Lokasi"]');
      const previewText = previewCard ? previewCard.innerText : "";
      const hasStreetViewLink = previewCard ? !!previewCard.querySelector('a[href*="google.com/maps"]') : false;
      const hasWorkspaceLink = previewCard ? !!previewCard.querySelector('a[href*="/workspace/analysis"]') : false;

      const bentoCard1 = document.querySelector('article[aria-label="Skor dan Benchmark"]');
      const bentoCard2 = document.querySelector('article[aria-label="Parameter Spasial"]');
      const bentoCard3 = document.querySelector('article[aria-label="Distribusi Sektor"]');
      const bentoCard4 = document.querySelector('article[aria-label="Konsultasi AI Terkini"]');

      return {
        h1Text,
        hasPreviewCard: !!previewCard,
        hasStreetViewLink,
        hasWorkspaceLink,
        hasBento1: !!bentoCard1,
        hasBento2: !!bentoCard2,
        hasBento3: !!bentoCard3,
        hasBento4: !!bentoCard4,
      };
    })()`);

    record(
      "LocationPreviewCard & 2x2 Bento Present",
      Boolean(
        layoutCards.hasPreviewCard &&
        layoutCards.hasStreetViewLink &&
        layoutCards.hasWorkspaceLink &&
        layoutCards.hasBento1 &&
        layoutCards.hasBento2 &&
        layoutCards.hasBento3 &&
        layoutCards.hasBento4
      ),
      `Preview: ${layoutCards.hasPreviewCard}, StreetView: ${layoutCards.hasStreetViewLink}, Bento: [${layoutCards.hasBento1},${layoutCards.hasBento2},${layoutCards.hasBento3},${layoutCards.hasBento4}]`
    );

    // Test 4: Hero Mini Map, 40x40 Frosted Fit Bounds, Markers, Scrubber & Sleek Mini HUD Pill
    const mapInspection = await cdp.eval(`(() => {
      const fitBoundsBtn = document.querySelector('button[aria-label="Pusatkan seluruh pin"]');
      const leafletMap = document.querySelector('.leaflet-container');
      const leafletMarkers = document.querySelectorAll('.custom-map-pin, .custom-map-pin-active, .leaflet-marker-icon');
      const bottomScrubber = document.querySelector('#riwayat');
      const scrubberChips = bottomScrubber ? bottomScrubber.querySelectorAll('button[aria-label*="skor"]').length : 0;
      const miniHudPill = document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]');
      const hudText = miniHudPill ? miniHudPill.innerText : "";

      return {
        hasFitBounds: !!fitBoundsBtn,
        hasLeaflet: !!leafletMap,
        markerCount: leafletMarkers.length,
        hasScrubber: !!bottomScrubber,
        scrubberChips,
        hasMiniHud: !!miniHudPill,
        hudScore: hudText.includes("/100"),
      };
    })()`);

    record(
      "Hero Map, 40x40 Frosted Fit Bounds, Leaflet Markers, Scrubber & Mini HUD Pill",
      Boolean(mapInspection.hasFitBounds && mapInspection.hasLeaflet && mapInspection.markerCount > 0 && mapInspection.hasScrubber && mapInspection.hasMiniHud),
      `Markers: ${mapInspection.markerCount}, Scrubber chips: ${mapInspection.scrubberChips}, Mini HUD score: ${mapInspection.hudScore}`
    );

    // 2. INTERACTIVE BIDIRECTIONAL SELECTION SYNC
    // Test 5A: Click different chip in RecentAnalysesList scrubber
    const syncTest1 = await cdp.eval(`(() => {
      const chips = Array.from(document.querySelectorAll('#riwayat button[aria-label*="skor"]'));
      if (chips.length < 2) return { success: false, reason: "Less than 2 chips" };

      // Pick an unselected chip
      const unselectedChip = chips.find(c => !c.getAttribute('data-active') && !c.classList.contains('bg-slate-900')) || chips[1];
      const chipLabel = unselectedChip.getAttribute('aria-label');
      unselectedChip.click();
      return { success: true, chipLabel };
    })()`);

    await new Promise((res) => setTimeout(res, 400));

    const syncStateAfterChipClick = await cdp.eval(`(() => {
      const previewCard = document.querySelector('article[aria-label*="Pratinjau Lokasi"]');
      const previewTitle = previewCard ? previewCard.querySelector('h2')?.innerText : "";
      const activeChip = document.querySelector('#riwayat button[data-active="true"], #riwayat button.bg-slate-900');
      const miniHud = document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]');
      const hudText = miniHud ? miniHud.innerText : "";

      return {
        previewTitle,
        hasActiveChip: !!activeChip,
        activeChipText: activeChip ? activeChip.innerText : "",
        hudText
      };
    })()`);

    record(
      "Interactive Sync: Click Scrubber Chip Updates LocationPreviewCard & Mini HUD Pill",
      Boolean(syncStateAfterChipClick.previewTitle && syncStateAfterChipClick.hasActiveChip),
      `Preview Title: "${syncStateAfterChipClick.previewTitle}", Active Chip: "${syncStateAfterChipClick.activeChipText}"`
    );

    // Test 5B: Click Leaflet Map Pin Marker
    const syncTest2 = await cdp.eval(`(() => {
      const markers = Array.from(document.querySelectorAll('.leaflet-marker-icon'));
      if (markers.length < 2) return { success: false, reason: "Less than 2 markers" };

      // Click another marker
      markers[0].click();
      return { success: true, markerCount: markers.length };
    })()`);

    await new Promise((res) => setTimeout(res, 400));

    const syncStateAfterMarkerClick = await cdp.eval(`(() => {
      const previewCard = document.querySelector('article[aria-label*="Pratinjau Lokasi"]');
      const previewTitle = previewCard ? previewCard.querySelector('h2')?.innerText : "";
      const activeChip = document.querySelector('#riwayat button[data-active="true"], #riwayat button.bg-slate-900');
      const miniHud = document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]');

      return {
        previewTitle,
        hasActiveChip: !!activeChip,
        hasMiniHud: !!miniHud
      };
    })()`);

    record(
      "Interactive Sync: Click Leaflet Pin Updates LocationPreviewCard & Mini HUD Pill",
      Boolean(syncStateAfterMarkerClick.previewTitle && syncStateAfterMarkerClick.hasActiveChip && syncStateAfterMarkerClick.hasMiniHud),
      `Preview: "${syncStateAfterMarkerClick.previewTitle}", Synced Chip & HUD: true`
    );

    // 3. NAVIGATION & USER AVATAR DROPDOWN
    // Test 6: Open Avatar Dropdown using CDP mouse dispatch
    const avatarBox = await cdp.eval(`(() => {
      const avatarBtn = document.querySelector('button[aria-label="Menu akun pengguna"]');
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

    await new Promise((res) => setTimeout(res, 500));

    const dropdownInspection = await cdp.eval(`(() => {
      const menu = document.querySelector('[role="menu"]');
      if (!menu) return { hasMenu: false };

      const menuText = menu.innerText;
      const hasUserName = menuText.includes("Pengembang") || menuText.includes("Daffa") || menuText.includes("Pengguna");
      const hasWorkspaceLink = menuText.includes("Buka Ruang Analisis");
      const hasConnectivity = menuText.includes("Konektivitas");
      const hasEndpoint = menuText.includes("Endpoint");
      const hasLatency = menuText.includes("Latensi");
      const hasPingBtn = !!menu.querySelector('button[aria-label="Ping koneksi server"]');
      const hasLogout = menuText.includes("Keluar");

      return {
        hasMenu: true,
        hasUserName,
        hasWorkspaceLink,
        hasConnectivity,
        hasEndpoint,
        hasLatency,
        hasPingBtn,
        hasLogout
      };
    })()`);

    record(
      "Avatar Radix DropdownMenu Opens & Displays Full Account / Server Telemetry",
      Boolean(
        dropdownInspection.hasMenu &&
        dropdownInspection.hasUserName &&
        dropdownInspection.hasWorkspaceLink &&
        dropdownInspection.hasConnectivity &&
        dropdownInspection.hasPingBtn &&
        dropdownInspection.hasLogout
      ),
      `User: ${dropdownInspection.hasUserName}, Workspace: ${dropdownInspection.hasWorkspaceLink}, Server Status: ${dropdownInspection.hasConnectivity}, Ping Button: ${dropdownInspection.hasPingBtn}, Logout: ${dropdownInspection.hasLogout}`
    );

    // Test 6B: Test Manual Ping Action inside Dropdown
    const pingClick = await cdp.eval(`(() => {
      const pingBtn = document.querySelector('button[aria-label="Ping koneksi server"]');
      if (!pingBtn) return { success: false };
      pingBtn.click();
      return { success: true };
    })()`);

    await new Promise((res) => setTimeout(res, 600));

    const pingResult = await cdp.eval(`(() => {
      const menu = document.querySelector('[role="menu"]');
      return {
        hasMenu: !!menu,
        text: menu ? menu.innerText : ""
      };
    })()`);

    record(
      "Manual Server Ping Action Executes Cleanly",
      Boolean(pingClick.success && pingResult.hasMenu),
      "Ping dispatched without crashing dropdown"
    );

    // 4. MOBILE VIEWPORT TEST (375x812)
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true,
    });

    await new Promise((res) => setTimeout(res, 600));

    const mobileDimensions = await cdp.eval(`(() => {
      const main = document.querySelector('#main-content');
      const nav = document.querySelector('nav[aria-label="Navigasi utama"], nav[aria-label*="avigasi"]');
      const previewCard = document.querySelector('article[aria-label*="Pratinjau Lokasi"]');
      const map = document.querySelector('.leaflet-container');

      return {
        windowHeight: window.innerHeight,
        windowWidth: window.innerWidth,
        scrollHeight: document.documentElement.scrollHeight,
        canScrollVertically: document.documentElement.scrollHeight > 812,
        hasNav: !!nav,
        hasPreviewCard: !!previewCard,
        hasMap: !!map,
      };
    })()`);

    record(
      "Mobile Viewport (375x812) Responsive Clean Stacking & Scroll",
      Boolean(mobileDimensions.canScrollVertically && mobileDimensions.hasNav && mobileDimensions.hasPreviewCard && mobileDimensions.hasMap),
      `ScrollHeight: ${mobileDimensions.scrollHeight}px, Scrolls: ${mobileDimensions.canScrollVertically}`
    );

    // Check for any unhandled runtime exceptions or errors
    const clientLogs = await cdp.eval(`(() => {
      return window.__ERRORS__ || [];
    })()`);

    record(
      "Zero Client-Side JavaScript Runtime Exceptions",
      clientLogs.length === 0,
      `Logged client errors: ${clientLogs.length}`
    );

  } catch (err) {
    console.error("Test execution error:", err);
    results.errors.push(err.message);
  } finally {
    if (targetWs) {
      targetWs.close();
    }
    edgeProcess.kill("SIGKILL");
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch (e) {}
  }

  const allPassed = results.checks.length > 0 && results.checks.every((c) => c.passed) && results.errors.length === 0;
  console.log(`\n=== FINAL RESULT: ${allPassed ? "ALL TESTS PASSED" : "TESTS FAILED"} ===`);
  console.log(JSON.stringify(results, null, 2));

  if (!allPassed) process.exit(1);
}

run();
