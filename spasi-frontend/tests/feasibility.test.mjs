import test from "node:test";
import assert from "node:assert/strict";
import {
  FEASIBILITY_THRESHOLDS,
  classifyScore,
  formatScore,
  FEASIBILITY_PALETTE,
  FEASIBILITY_STRIP_ZONES,
  FEASIBILITY_STRIP_ZONES_DARK,
} from "../src/lib/feasibility.ts";

test("FEASIBILITY_THRESHOLDS has canonical values 50 and 80", () => {
  assert.equal(FEASIBILITY_THRESHOLDS.layak, 50);
  assert.equal(FEASIBILITY_THRESHOLDS.sangatLayak, 80);
});

test("classifyScore classifies scores accurately per thresholds", () => {
  assert.equal(classifyScore(100), "Sangat Layak");
  assert.equal(classifyScore(80), "Sangat Layak");
  assert.equal(classifyScore(81), "Sangat Layak");
  assert.equal(classifyScore(79.9), "Layak");
  assert.equal(classifyScore(50), "Layak");
  assert.equal(classifyScore(63.2), "Layak");
  assert.equal(classifyScore(49.9), "Kurang Layak");
  assert.equal(classifyScore(41.8), "Kurang Layak");
  assert.equal(classifyScore(0), "Kurang Layak");
});

test("formatScore formats score to 1 decimal place consistently", () => {
  assert.equal(formatScore(84.5), "84.5");
  assert.equal(formatScore(84), "84.0");
  assert.equal(formatScore(0), "0.0");
  assert.equal(formatScore(67.64), "67.6");
  assert.equal(formatScore(100), "100.0");
});

test("FEASIBILITY_PALETTE maps to token classes and semantic values", () => {
  assert.equal(FEASIBILITY_PALETTE["Sangat Layak"].dot, "#16A34A");
  assert.equal(FEASIBILITY_PALETTE["Sangat Layak"].dotClass, "bg-tier-success-dot");
  assert.match(FEASIBILITY_PALETTE["Sangat Layak"].badge, /tier-success/);
  assert.match(FEASIBILITY_PALETTE["Sangat Layak"].badgeDark, /emerald-300/);

  assert.equal(FEASIBILITY_PALETTE["Layak"].dot, "#D97706");
  assert.equal(FEASIBILITY_PALETTE["Layak"].dotClass, "bg-tier-warning-dot");
  assert.match(FEASIBILITY_PALETTE["Layak"].badge, /tier-warning/);
  assert.match(FEASIBILITY_PALETTE["Layak"].badgeDark, /amber-300/);

  assert.equal(FEASIBILITY_PALETTE["Kurang Layak"].dot, "#DC2626");
  assert.equal(FEASIBILITY_PALETTE["Kurang Layak"].dotClass, "bg-tier-danger-dot");
  assert.match(FEASIBILITY_PALETTE["Kurang Layak"].badge, /tier-danger/);
  assert.match(FEASIBILITY_PALETTE["Kurang Layak"].badgeDark, /rose-300/);
});

test("FEASIBILITY_STRIP_ZONES provides 3 sequential background fills", () => {
  assert.equal(FEASIBILITY_STRIP_ZONES.length, 3);
  assert.equal(FEASIBILITY_STRIP_ZONES[0], "#FEE2E2");
  assert.equal(FEASIBILITY_STRIP_ZONES[1], "#FEF3C7");
  assert.equal(FEASIBILITY_STRIP_ZONES[2], "#DCFCE7");
  assert.equal(FEASIBILITY_STRIP_ZONES_DARK.length, 3);
  assert.match(FEASIBILITY_STRIP_ZONES_DARK[0], /rgba/);
  assert.match(FEASIBILITY_STRIP_ZONES_DARK[2], /rgba/);
});
