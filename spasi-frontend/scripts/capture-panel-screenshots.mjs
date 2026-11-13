import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9298;
const TARGET_URL = "http://localhost:3000/home";
const OUTPUT_DIR = "C:\\Users\\daffabisma\\.gemini\\antigravity\\brain\\497e1ac7-8cd7-4e27-95d4-aa440ac90215\\screenshots";

if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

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
}

async function run() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "spasi-edge-cap-"));
  console.log("Launching Edge with isolated profile...");
  const edgeProcess = spawn(
    EDGE_PATH,
    [
      `--remote-debugging-port=${PORT}`,
      `--user-data-dir=${tempDir}`,
      "--headless=new",
      "--disable-gpu",
      "--disable-extensions",
      "--window-size=1920,1080",
      TARGET_URL,
    ],
    { stdio: "ignore" }
  );

  try {
    for (let i = 0; i < 30; i++) {
      try {
        const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
        if (r.ok) break;
      } catch {
        await new Promise((res) => setTimeout(res, 200));
      }
    }

    const tabsRes = await fetch(`http://127.0.0.1:${PORT}/json`);
    const tabs = await tabsRes.json();
    console.log("Found tabs:", tabs.map((t) => ({ type: t.type, url: t.url, title: t.title })));
    const pageTab = tabs.find((t) => t.type === "page" && t.url.includes("/home")) || tabs.find((t) => t.type === "page") || tabs[0];
    console.log("Target tab:", pageTab.title, pageTab.url);

    const targetWs = new WebSocket(pageTab.webSocketDebuggerUrl);
    await new Promise((res, rej) => {
      targetWs.onopen = res;
      targetWs.onerror = rej;
    });

    const cdp = new CDPClient(targetWs);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");

    // Wait for hydration
    for (let i = 0; i < 60; i++) {
      try {
        const check = await cdp.eval(`(() => {
          const aside = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
          const text = document.body.innerText;
          return {
            hasAside: !!aside,
            asideWidth: aside ? aside.offsetWidth : 0,
            hasPortofolio: text.includes('Portofolio'),
            hasBenchmark: text.includes('Skor & Benchmark'),
            hasAnalisisBaru: text.includes('Analisis baru')
          };
        })()`);
        if (check?.hasAside && check?.hasPortofolio && check?.hasBenchmark) {
          console.log("Hydration verified:", check);
          break;
        }
      } catch (err) {
        console.log("Waiting for hydration...", err.message);
      }
      await new Promise((res) => setTimeout(res, 400));
    }

    // Wait 3s for Leaflet map tiles, fonts, and smooth layout settle
    await new Promise((res) => setTimeout(res, 3000));

    const SIZES = [
      { name: "1920x1080", w: 1920, h: 1080 },
      { name: "1440x900", w: 1440, h: 900 },
      { name: "1280x720", w: 1280, h: 720 },
    ];

    for (const size of SIZES) {
      console.log(`Setting viewport: ${size.name}`);
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: size.w,
        height: size.h,
        deviceScaleFactor: 1,
        mobile: false,
      });
      await new Promise((res) => setTimeout(res, 1000));

      // Scroll panel to top
      await cdp.eval(`(() => {
        const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
        if (panel) panel.scrollTop = 0;
      })()`);
      await new Promise((res) => setTimeout(res, 500));

      // Capture top
      const topShot = await cdp.send("Page.captureScreenshot", { format: "png" });
      const topPath = path.join(OUTPUT_DIR, `${size.name}_top.png`);
      fs.writeFileSync(topPath, Buffer.from(topShot.data, "base64"));
      console.log(`Saved screenshot: ${topPath}`);

      // Scroll panel to bottom
      await cdp.eval(`(() => {
        const panel = document.querySelector('aside[aria-label="Panel informasi lokasi"]');
        if (panel) panel.scrollTop = panel.scrollHeight;
      })()`);
      await new Promise((res) => setTimeout(res, 500));

      // Capture scrolled
      const scrolledShot = await cdp.send("Page.captureScreenshot", { format: "png" });
      const scrolledPath = path.join(OUTPUT_DIR, `${size.name}_scrolled.png`);
      fs.writeFileSync(scrolledPath, Buffer.from(scrolledShot.data, "base64"));
      console.log(`Saved screenshot: ${scrolledPath}`);
    }

    targetWs.close();
    console.log("All screenshots captured successfully.");
  } finally {
    edgeProcess.kill();
  }
}

run().catch((err) => {
  console.error("Error:", err);
  process.exit(1);
});
