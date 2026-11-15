import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { BOGOR_CENTER, calculateBufferZoom, isNearBogor } from "../src/lib/geo.ts";

test("BOGOR_CENTER points to Kota Bogor coordinates", () => {
  assert.deepEqual(BOGOR_CENTER, [-6.5971, 106.806]);
  assert.equal(isNearBogor(BOGOR_CENTER[0], BOGOR_CENTER[1]), true);
});

test("isNearBogor validates Bogor bounding box", () => {
  assert.equal(isNearBogor(-6.5971, 106.806), true);
  assert.equal(isNearBogor(-6.2, 106.5), true);
  assert.equal(isNearBogor(-7.2, 107.2), true);
  assert.equal(isNearBogor(-6.1, 106.8), false);
  assert.equal(isNearBogor(-6.6, 107.5), false);
});

test("calculateBufferZoom clamps zoom within [12, 16] and handles invalid inputs", () => {
  assert.equal(calculateBufferZoom(-6.5971, 0, 800), 13);
  assert.equal(calculateBufferZoom(-6.5971, 1000, 0), 13);

  const smallRadiusZoom = calculateBufferZoom(-6.5971, 250, 900);
  const largeRadiusZoom = calculateBufferZoom(-6.5971, 5000, 900);

  assert.ok(smallRadiusZoom >= 12 && smallRadiusZoom <= 16);
  assert.ok(largeRadiusZoom >= 12 && largeRadiusZoom <= 16);
  assert.ok(smallRadiusZoom >= largeRadiusZoom);
});

test("AiContent matches scanResult analysis_id to selectedAnalysis before reusing POIs", () => {
  const aiContentPath = path.join(process.cwd(), "src", "components", "home", "AiContent.tsx");
  const source = fs.readFileSync(aiContentPath, "utf-8");
  assert.match(
    source,
    /scanResult\.analysis_id\s*===\s*selectedAnalysis\.analysis_id/,
    "AiContent must match scanResult.analysis_id to selectedAnalysis.analysis_id"
  );
  assert.equal(source.includes("83"), false, "AiContent must not contain hardcoded fallback 83");
});
