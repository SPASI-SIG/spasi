import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const SRC_DIR = path.join(process.cwd(), "src");
const HOME_COMPONENTS_DIR = path.join(SRC_DIR, "components", "home");

test("Deficiency 1: Zero transition-all in src/components/home and src/app/terms", () => {
  const filesToCheck = [
    path.join(HOME_COMPONENTS_DIR, "AboutModal.tsx"),
    path.join(HOME_COMPONENTS_DIR, "SettingsModal.tsx"),
    path.join(HOME_COMPONENTS_DIR, "DetailCard.tsx"),
    path.join(HOME_COMPONENTS_DIR, "HomeHub.tsx"),
    path.join(SRC_DIR, "app", "terms", "page.tsx"),
  ];

  for (const filePath of filesToCheck) {
    const content = fs.readFileSync(filePath, "utf-8");
    const hasTransitionAll = /\btransition-all\b/.test(content);
    assert.equal(
      hasTransitionAll,
      false,
      `Found forbidden 'transition-all' in ${path.relative(process.cwd(), filePath)}`
    );
  }
});

test("Deficiency 2: Radix UI Dialog primitives used in AboutModal and SettingsModal", () => {
  const aboutModal = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "AboutModal.tsx"), "utf-8");
  assert.match(aboutModal, /@radix-ui\/react-dialog/, "AboutModal must import @radix-ui/react-dialog");
  assert.match(aboutModal, /<Dialog\.Root/, "AboutModal must use Dialog.Root");
  assert.match(aboutModal, /<Dialog\.Portal/, "AboutModal must use Dialog.Portal");
  assert.match(aboutModal, /<Dialog\.Overlay/, "AboutModal must use Dialog.Overlay");
  assert.match(aboutModal, /<Dialog\.Content/, "AboutModal must use Dialog.Content");
  assert.match(aboutModal, /<Dialog\.Title/, "AboutModal must use Dialog.Title");

  const settingsModal = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "SettingsModal.tsx"), "utf-8");
  assert.match(settingsModal, /@radix-ui\/react-dialog/, "SettingsModal must import @radix-ui/react-dialog");
  assert.match(settingsModal, /<Dialog\.Root/, "SettingsModal must use Dialog.Root");
  assert.match(settingsModal, /<Dialog\.Portal/, "SettingsModal must use Dialog.Portal");
  assert.match(settingsModal, /<Dialog\.Overlay/, "SettingsModal must use Dialog.Overlay");
  assert.match(settingsModal, /<Dialog\.Content/, "SettingsModal must use Dialog.Content");
  assert.match(settingsModal, /<Dialog\.Title/, "SettingsModal must use Dialog.Title");
});

test("Deficiency 3: SidePanel implements AnimatePresence and motion.div for panel transitions", () => {
  const sidePanel = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "SidePanel.tsx"), "utf-8");
  assert.match(sidePanel, /AnimatePresence/, "SidePanel must use AnimatePresence");
  assert.match(sidePanel, /motion\.div/, "SidePanel must wrap panel content in motion.div");
  assert.match(sidePanel, /key=\{activePanel\}/, "SidePanel motion.div must be keyed on activePanel");
  assert.match(sidePanel, /useReducedMotion/, "SidePanel must support useReducedMotion");
});

test("Deficiency 4: Magic UI NumberTicker component exists and is used in DetailCard", () => {
  const tickerPath = path.join(SRC_DIR, "components", "magicui", "NumberTicker.tsx");
  assert.equal(fs.existsSync(tickerPath), true, "NumberTicker.tsx must exist in src/components/magicui/");

  const tickerContent = fs.readFileSync(tickerPath, "utf-8");
  assert.match(tickerContent, /useReducedMotion/, "NumberTicker must support useReducedMotion");
  assert.match(tickerContent, /tabular-nums/, "NumberTicker must include tabular-nums");

  const detailCard = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "DetailCard.tsx"), "utf-8");
  assert.match(detailCard, /NumberTicker/, "DetailCard must use NumberTicker for score numeral");
});

test("Deficiency 5: StatusBar implements scale(0.96) -> scale(1) with top center transform-origin", () => {
  const statusBar = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "StatusBar.tsx"), "utf-8");
  assert.match(statusBar, /scale:\s*0\.96/, "StatusBar must use scale(0.96)");
  assert.match(statusBar, /scale:\s*1/, "StatusBar must animate to scale(1)");
  assert.match(statusBar, /transformOrigin:\s*["']top center["']/, "StatusBar must specify top center transform-origin");
  assert.match(statusBar, /AnimatePresence/, "StatusBar must wrap expanded/collapsed transitions in AnimatePresence");
});

test("Deficiency 6: Tabular-nums enforced on metrics in MapLegend and RiwayatContent", () => {
  const legend = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "MapLegend.tsx"), "utf-8");
  assert.match(legend, /tabular-nums/, "MapLegend must include tabular-nums on thresholds");

  const riwayat = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "RiwayatContent.tsx"), "utf-8");
  assert.match(riwayat, /tabular-nums/, "RiwayatContent must include tabular-nums on scores");
});

test("Deficiency 7: RingkasanContent handles empty recent_analyses without indefinite skeleton", () => {
  const ringkasan = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "RingkasanContent.tsx"), "utf-8");
  assert.match(ringkasan, /overview\.recent_analyses\.length === 0/, "RingkasanContent must explicitly check for empty recent_analyses");
  assert.match(ringkasan, /Belum ada lokasi yang dianalisis/, "RingkasanContent must show empty message rather than infinite skeleton");
});

test("Deficiency 8: Zero unused imports in inspected modal/content components", () => {
  const aboutModal = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "AboutModal.tsx"), "utf-8");
  assert.equal(/import.*Info.*from "lucide-react"/.test(aboutModal), false, "AboutModal must not import unused Info");

  const settingsModal = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "SettingsModal.tsx"), "utf-8");
  assert.equal(/import.*GraduationCap.*from "lucide-react"/.test(settingsModal), false, "SettingsModal must not import unused GraduationCap");

  const riwayat = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "RiwayatContent.tsx"), "utf-8");
  assert.equal(/import.*FileText.*from "lucide-react"/.test(riwayat), false, "RiwayatContent must not import unused FileText");
});

test("Deficiency 9: Lainnya toggle deadlock prevented with data-dock-lainnya-trigger", () => {
  const dock = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "FloatingDock.tsx"), "utf-8");
  assert.match(dock, /data-dock-lainnya-trigger/, "FloatingDock must mark Lainnya button with data-dock-lainnya-trigger");

  const lainnya = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "LainnyaMenu.tsx"), "utf-8");
  assert.match(lainnya, /data-dock-lainnya-trigger/, "LainnyaMenu must ignore clicks on trigger to avoid toggle deadlock");
});

test("Deficiency 10: TrendIcon has explicit strokeWidth={1.25} in DetailCard", () => {
  const detail = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "DetailCard.tsx"), "utf-8");
  assert.match(detail, /<TrendIcon[^>]*strokeWidth=\{1\.25\}/, "TrendIcon must have uniform strokeWidth={1.25}");
});

test("Deficiency 11: Zero dead /workspace/analysis links in src/components/home", () => {
  const detail = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "DetailCard.tsx"), "utf-8");
  assert.equal(detail.includes("/workspace/analysis"), false, "DetailCard must not link to purged /workspace/analysis");

  const aiConsult = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "AiConsult.tsx"), "utf-8");
  assert.equal(aiConsult.includes("/workspace/analysis"), false, "AiConsult must not link to purged /workspace/analysis");
});

test("Deficiency 12: Uniform active:scale-[0.97] on LocationList and ServerStatusIndicator", () => {
  const locList = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "LocationList.tsx"), "utf-8");
  assert.match(locList, /active:scale-\[0\.97\]/, "LocationList must use active:scale-[0.97]");

  const serverIndicator = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "ServerStatusIndicator.tsx"), "utf-8");
  assert.match(serverIndicator, /active:scale-\[0\.97\]/, "ServerStatusIndicator ping button must use active:scale-[0.97]");
});

test("Deficiency 13: StatusBar pure scale(0.96) without y translation jitter", () => {
  const statusBar = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "StatusBar.tsx"), "utf-8");
  assert.equal(/initial=\{[^}]*y:\s*-4/.test(statusBar), false, "StatusBar must not have y: -4 translation jitter");
});

test("Deficiency 14: LainnyaMenu dynamic positioning avoids dock clipping", () => {
  const lainnya = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "LainnyaMenu.tsx"), "utf-8");
  assert.match(lainnya, /isPanelOpen\s*\?\s*["']top-14["']\s*:\s*["']top-\[72px\]/, "LainnyaMenu must position below floating dock when panel is closed");

  const homeHub = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "HomeHub.tsx"), "utf-8");
  assert.match(homeHub, /isPanelOpen=\{activePanel\s*!==\s*null\}/, "HomeHub must pass isPanelOpen to LainnyaMenu");
});

test("Deficiency 15: handleRecenter in HomeHub falls back to default coordinates when selectedAnalysis is null", () => {
  const homeHub = fs.readFileSync(path.join(HOME_COMPONENTS_DIR, "HomeHub.tsx"), "utf-8");
  assert.match(homeHub, /selectedAnalysis\?\.coordinates\s*\?\?\s*\[-6\.5971,\s*106\.806\]/, "handleRecenter must fall back to default Bogor coordinates");
});

test("Deficiency 16: Zero legacy /workspace/analysis references in landing mockups and MEMORY.md", () => {
  const hero = fs.readFileSync(path.join(SRC_DIR, "components", "landing", "HeroSection.tsx"), "utf-8");
  assert.equal(hero.includes("/workspace/analysis"), false, "HeroSection must not contain /workspace/analysis");

  const sector = fs.readFileSync(path.join(SRC_DIR, "components", "landing", "SectorShowcase.tsx"), "utf-8");
  assert.equal(sector.includes("/workspace/analysis"), false, "SectorShowcase must not contain /workspace/analysis");

  const memory = fs.readFileSync(path.join(process.cwd(), ".agents", "MEMORY.md"), "utf-8");
  assert.equal(memory.includes("/workspace/analysis?sector="), false, "MEMORY.md must not contain /workspace/analysis?sector=");
});


