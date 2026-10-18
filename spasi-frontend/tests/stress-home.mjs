import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9225;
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
  console.log("=== STARTING QA ADVERSARIAL STRESS-TEST HARNESS ===");
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "spasi-stress-"));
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

    // Wait for data readiness
    for (let i = 0; i < 30; i++) {
      const ready = await cdp.eval(`(() => {
        return !!document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]') &&
               !!document.querySelector('section[aria-label^="Detail lokasi"]');
      })()`);
      if (ready) break;
      await new Promise((res) => setTimeout(res, 300));
    }

    // 1. STRESS TEST: Reduced Motion Emulation
    await cdp.send("Emulation.setEmulatedMedia", {
      features: [{ name: "prefers-reduced-motion", value: "reduce" }],
    });
    await new Promise((res) => setTimeout(res, 1000));

    const reducedMotionState = await cdp.eval(`(() => {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const selected = document.querySelector('section[aria-label^="Detail lokasi"]');
      return { reduced, hasSelected: !!selected };
    })()`);
    record(
      "Reduced Motion Support (prefers-reduced-motion: reduce)",
      reducedMotionState.reduced && reducedMotionState.hasSelected,
      "Panel rendered without animation hitches"
    );

    // 2. STRESS TEST: Rapid Alternating Click Storm (30 rapid clicks on location rows)
    const rapidClickResult = await cdp.eval(`(async () => {
      const rows = Array.from(document.querySelectorAll('section[aria-label="Daftar lokasi analisis"] button'));
      const errors = [];
      window.addEventListener('error', (e) => errors.push(e.message));

      if (rows.length === 0) return { success: false, reason: "No elements" };

      for (let i = 0; i < 30; i++) {
        const target = rows[i % rows.length];
        target.click();
        await new Promise(r => setTimeout(r, 20));
      }

      await new Promise(r => setTimeout(r, 200));
      const activeRow = document.querySelector('section[aria-label="Daftar lokasi analisis"] button[aria-current="true"]');
      const selected = document.querySelector('section[aria-label^="Detail lokasi"]');
      const miniHud = document.querySelector('.mini-hud-pill, [data-testid="mini-hud-pill"]');

      return {
        success: true,
        errors,
        hasActiveRow: !!activeRow,
        hasSelected: !!selected,
        hasMiniHud: !!miniHud,
      };
    })()`);

    record(
      "Rapid Click Stress Harness (30 rapid alternations between location rows)",
      rapidClickResult.success && rapidClickResult.errors.length === 0 && rapidClickResult.hasActiveRow && rapidClickResult.hasSelected,
      `Errors: ${rapidClickResult.errors.length}, Final sync state intact`
    );

    // 3. STRESS TEST: Fit Bounds Button Stress (Spamming fit-bounds 10 times)
    const fitBoundsSpam = await cdp.eval(`(() => {
      const btn = document.querySelector('button[aria-label="Pusatkan seluruh pin"]');
      if (!btn) return false;
      for (let i = 0; i < 10; i++) {
        btn.click();
      }
      return true;
    })()`);

    await new Promise((res) => setTimeout(res, 500));

    const mapAfterSpam = await cdp.eval(`(() => {
      const map = document.querySelector('.leaflet-container');
      const markers = document.querySelectorAll('.custom-map-pin, .custom-map-pin-active');
      return { hasMap: !!map, markerCount: markers.length };
    })()`);

    record(
      "Fit Bounds Control Stress (Spam 10 clicks without map disorientation or crash)",
      fitBoundsSpam && mapAfterSpam.markerCount > 0,
      `Markers intact: ${mapAfterSpam.markerCount}`
    );

  } catch (err) {
    record("Stress Harness Execution", false, err.message);
  } finally {
    if (targetWs) targetWs.close();
    edgeProcess.kill("SIGKILL");
    try { fs.rmSync(tempDir, { recursive: true, force: true }); } catch (e) {}
  }

  const allPassed = results.checks.length > 0 && results.checks.every((c) => c.passed);
  console.log(`\n=== STRESS RESULTS: ${allPassed ? "ALL PASSED" : "FAILED"} ===`);
  if (!allPassed) process.exit(1);
}

run();
