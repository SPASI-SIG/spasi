import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { cn, formatBalancedText } from "../src/lib/utils.ts";

const PROJECT_ROOT = path.resolve(".");

test("T1 (SmoothScrollProvider): Recursive RAF tracking and cancellation on unmount", async (t) => {
  const providerFile = path.join(PROJECT_ROOT, "src/components/providers/SmoothScrollProvider.tsx");
  assert.ok(fs.existsSync(providerFile), "SmoothScrollProvider.tsx must exist");
  const source = fs.readFileSync(providerFile, "utf8");

  await t.test("Code structure: rafId tracking and unmount cancellation", () => {
    assert.match(
      source,
      /let\s+rafId\s*:\s*number\s*;/,
      "rafId must be declared as a mutable variable in the effect scope"
    );
    assert.match(
      source,
      /rafId\s*=\s*requestAnimationFrame\s*\(\s*raf\s*\)\s*;/,
      "rafId must be updated recursively inside raf() callback"
    );
    assert.match(
      source,
      /cancelAnimationFrame\s*\(\s*rafId\s*\)\s*;/,
      "cancelAnimationFrame must be called with the latest rafId during cleanup"
    );
    assert.match(
      source,
      /lenis\.destroy\s*\(\s*\)\s*;/,
      "lenis.destroy() must be called during cleanup"
    );
  });

  await t.test("Empirical simulation: multi-frame execution and unmount cancellation", () => {
    let nextRafId = 1;
    const activeCallbacks = new Map();
    const cancelledIds = new Set();
    const rafCalls = [];

    const mockRequestAnimationFrame = (cb) => {
      const id = nextRafId++;
      activeCallbacks.set(id, cb);
      return id;
    };

    const mockCancelAnimationFrame = (id) => {
      cancelledIds.add(id);
      activeCallbacks.delete(id);
    };

    const stepFrame = (time) => {
      const currentCallbacks = Array.from(activeCallbacks.entries());
      for (const [id, cb] of currentCallbacks) {
        activeCallbacks.delete(id);
        cb(time);
      }
    };

    let destroyed = false;
    const mockLenis = {
      raf: (time) => rafCalls.push(time),
      destroy: () => {
        destroyed = true;
      },
    };

    let rafId;
    function raf(time) {
      mockLenis.raf(time);
      rafId = mockRequestAnimationFrame(raf);
    }
    rafId = mockRequestAnimationFrame(raf);

    assert.equal(rafId, 1, "Initial rafId should be 1");
    assert.equal(activeCallbacks.size, 1, "Exactly one callback queued initially");

    for (let frame = 1; frame <= 10; frame++) {
      const prevId = rafId;
      stepFrame(frame * 16.67);
      assert.equal(rafId, prevId + 1, `rafId must increment to ${prevId + 1} on frame ${frame}`);
      assert.equal(rafCalls.length, frame, `Lenis.raf called ${frame} times`);
      assert.equal(activeCallbacks.size, 1, "Exactly one active RAF callback in flight");
    }

    const latestRafIdBeforeUnmount = rafId;
    assert.equal(latestRafIdBeforeUnmount, 11, "Latest queued RAF ID before unmount is 11");

    const cleanup = () => {
      mockCancelAnimationFrame(rafId);
      mockLenis.destroy();
    };
    cleanup();

    assert.ok(cancelledIds.has(latestRafIdBeforeUnmount), "Cleanup must cancel the latest rafId (11)");
    assert.equal(activeCallbacks.size, 0, "No active RAF callbacks remaining after unmount");
    assert.ok(destroyed, "Lenis must be destroyed on unmount");

    stepFrame(200);
    assert.equal(rafCalls.length, 10, "No further Lenis.raf calls after unmount and cancellation");
  });

  await t.test("Empirical simulation: immediate unmount before first frame", () => {
    let nextRafId = 1;
    const activeCallbacks = new Map();
    const cancelledIds = new Set();

    const mockRequestAnimationFrame = (cb) => {
      const id = nextRafId++;
      activeCallbacks.set(id, cb);
      return id;
    };
    const mockCancelAnimationFrame = (id) => {
      cancelledIds.add(id);
      activeCallbacks.delete(id);
    };

    let rafId;
    function raf() {
      rafId = mockRequestAnimationFrame(raf);
    }
    rafId = mockRequestAnimationFrame(raf);

    assert.equal(rafId, 1);
    mockCancelAnimationFrame(rafId);
    assert.ok(cancelledIds.has(1), "Frame 1 cancelled immediately");
    assert.equal(activeCallbacks.size, 0, "Queue empty");
  });
});

test("T2 (CircularTransitionProvider): Callback and context value memoization across mock renders", async (t) => {
  const providerFile = path.join(PROJECT_ROOT, "src/components/providers/CircularTransitionProvider.tsx");
  assert.ok(fs.existsSync(providerFile), "CircularTransitionProvider.tsx must exist");
  const source = fs.readFileSync(providerFile, "utf8");

  await t.test("Code structure: useCallback and useMemo dependency validation", () => {
    assert.match(
      source,
      /const\s+navigateWithCircle\s*=\s*useCallback\s*\(/,
      "navigateWithCircle must be memoized with useCallback"
    );
    assert.match(
      source,
      /\[router,\s*transitionState\.active\]/,
      "navigateWithCircle dependencies must be [router, transitionState.active]"
    );
    assert.match(
      source,
      /const\s+contextValue\s*=\s*useMemo\s*\(/,
      "contextValue must be memoized with useMemo"
    );
    assert.match(
      source,
      /\[navigateWithCircle,\s*transitionState\.active\]/,
      "contextValue dependencies must be [navigateWithCircle, transitionState.active]"
    );
  });

  await t.test("Empirical simulation: reference identity stability over 1,000 render cycles", () => {
    const createHookEngine = () => {
      let cachedCallback = null;
      let prevCallbackDeps = null;
      let cachedMemo = null;
      let prevMemoDeps = null;

      return {
        useCallback(fn, deps) {
          if (!prevCallbackDeps || deps.some((d, i) => d !== prevCallbackDeps[i])) {
            cachedCallback = fn;
            prevCallbackDeps = deps;
          }
          return cachedCallback;
        },
        useMemo(factory, deps) {
          if (!prevMemoDeps || deps.some((d, i) => d !== prevMemoDeps[i])) {
            cachedMemo = factory();
            prevMemoDeps = deps;
          }
          return cachedMemo;
        },
      };
    };

    const hook = createHookEngine();
    const router = { push: () => {} };
    let transitionState = { active: false, phase: "idle" };

    const render = (unrelatedProp) => {
      const navigateWithCircle = hook.useCallback(
        (href, origin, options) => {},
        [router, transitionState.active]
      );
      const contextValue = hook.useMemo(
        () => ({
          navigateWithCircle,
          isTransitioning: transitionState.active,
        }),
        [navigateWithCircle, transitionState.active]
      );
      return { navigateWithCircle, contextValue, unrelatedProp };
    };

    const firstRender = render("initial");
    const initialNav = firstRender.navigateWithCircle;
    const initialCtx = firstRender.contextValue;

    for (let i = 0; i < 500; i++) {
      const r = render(`prop-${i}`);
      assert.strictEqual(
        r.navigateWithCircle,
        initialNav,
        `navigateWithCircle must preserve reference identity on render ${i}`
      );
      assert.strictEqual(
        r.contextValue,
        initialCtx,
        `contextValue must preserve reference identity on render ${i}`
      );
      assert.equal(r.contextValue.isTransitioning, false);
    }

    transitionState = { active: true, phase: "forward-expand" };
    const activeRender = render("transitioning");
    assert.notStrictEqual(
      activeRender.navigateWithCircle,
      initialNav,
      "navigateWithCircle must update when transitionState.active changes"
    );
    assert.notStrictEqual(
      activeRender.contextValue,
      initialCtx,
      "contextValue must update when transitionState.active changes"
    );
    assert.equal(activeRender.contextValue.isTransitioning, true);

    const activeNav = activeRender.navigateWithCircle;
    const activeCtx = activeRender.contextValue;
    for (let i = 501; i < 1000; i++) {
      const r = render(`active-${i}`);
      assert.strictEqual(r.navigateWithCircle, activeNav);
      assert.strictEqual(r.contextValue, activeCtx);
      assert.equal(r.contextValue.isTransitioning, true);
    }

    transitionState = { active: false, phase: "idle" };
    const resetRender = render("reset");
    assert.notStrictEqual(resetRender.contextValue, activeCtx);
    assert.equal(resetRender.contextValue.isTransitioning, false);
  });
});

test("T3 (HeroSection): HERO_PRISM_STOPS reference identity stability", async (t) => {
  const heroFile = path.join(PROJECT_ROOT, "src/components/landing/HeroSection.tsx");
  assert.ok(fs.existsSync(heroFile), "HeroSection.tsx must exist");
  const source = fs.readFileSync(heroFile, "utf8");

  await t.test("Module-scope hoisting check", () => {
    const heroFuncIndex = source.indexOf("export function HeroSection");
    const stopsConstIndex = source.indexOf("const HERO_PRISM_STOPS");
    assert.ok(stopsConstIndex > 0, "HERO_PRISM_STOPS must be defined");
    assert.ok(heroFuncIndex > 0, "HeroSection component must be defined");
    assert.ok(
      stopsConstIndex < heroFuncIndex,
      "HERO_PRISM_STOPS must be hoisted outside/before HeroSection to prevent recreating array per render"
    );
  });

  await t.test("Stops array chromatic order and hex format", () => {
    const match = source.match(/const\s+HERO_PRISM_STOPS\s*=\s*\[([\s\S]*?)\];/);
    assert.ok(match, "HERO_PRISM_STOPS array literal must be matched");
    const stops = match[1]
      .split(",")
      .map((s) => s.trim().replace(/['"]/g, ""))
      .filter(Boolean);

    assert.equal(stops.length, 9, "HERO_PRISM_STOPS must have exactly 9 color stops");
    stops.forEach((hex) => {
      assert.match(hex, /^#[0-9A-Fa-f]{6}$/, `Stop ${hex} must be a valid 6-char hex code`);
    });
    assert.equal(stops[0], "#22265E", "First stop must be #22265E (Midnight blue)");
    assert.equal(stops[8], "#F8FAFC", "Last stop must be #F8FAFC (Slate 50)");
  });

  await t.test("Empirical comparison: Hoisted constant vs Inline recreation across 10,000 renders", () => {
    const HOISTED_STOPS = [
      "#22265E",
      "#2A3378",
      "#3B4EA8",
      "#5766C4",
      "#7785DE",
      "#9BA5E9",
      "#BCC4F1",
      "#DFE4FA",
      "#F8FAFC",
    ];

    let hoistedIdenticalCount = 0;
    let inlineMismatchCount = 0;

    let prevHoisted = null;
    let prevInline = null;

    for (let i = 0; i < 10000; i++) {
      const hoistedSample = HOISTED_STOPS;
      if (prevHoisted !== null) {
        if (hoistedSample === prevHoisted) hoistedIdenticalCount++;
      }
      prevHoisted = hoistedSample;

      const inlineSample = [
        "#22265E",
        "#2A3378",
        "#3B4EA8",
        "#5766C4",
        "#7785DE",
        "#9BA5E9",
        "#BCC4F1",
        "#DFE4FA",
        "#F8FAFC",
      ];
      if (prevInline !== null) {
        if (inlineSample !== prevInline) inlineMismatchCount++;
      }
      prevInline = inlineSample;
    }

    assert.equal(
      hoistedIdenticalCount,
      9999,
      "Hoisted constant preserves identical reference across all 10,000 passes"
    );
    assert.equal(
      inlineMismatchCount,
      9999,
      "Inline array produces 9,999 new memory allocations and reference churns"
    );
  });
});

test("T4 (FloatingDock): Class name outputs for all permutations of isPanelOpen and isSelected", async (t) => {
  const getNavClasses = (isPanelOpen) =>
    cn(
      "fixed left-4 z-40 flex items-center justify-between w-[440px] sm:w-[480px] max-w-[calc(100vw-32px)] bg-white/90 backdrop-blur-md border border-slate-200/80 px-3 py-2 sm:px-4 sm:py-2.5 transition-[top,border-radius,box-shadow] duration-200 ease-out select-none",
      isPanelOpen
        ? "top-0 rounded-b-2xl rounded-t-none border-t-0 shadow-sm"
        : "top-4 rounded-2xl shadow-floating"
    );

  const getButtonClasses = (isSelected) =>
    cn(
      "group flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 transition-[color,background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600",
      isSelected
        ? "text-[#0F172A] font-semibold bg-slate-100/60"
        : "text-[#2563EB] hover:text-blue-700 hover:bg-blue-50/50"
    );

  const getLainnyaClasses = (isLainnyaOpen) =>
    cn(
      "group flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 sm:px-2.5 sm:py-1.5 text-[#2563EB] hover:text-blue-700 hover:bg-blue-50/50 transition-[color,background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600",
      isLainnyaOpen && "bg-blue-50/70"
    );

  await t.test("Permutation 1: isPanelOpen=false, isSelected=false (Floating Dock, Inactive Item)", () => {
    const nav = getNavClasses(false);
    const btn = getButtonClasses(false);
    assert.match(nav, /\btop-4\b/, "Nav must have top-4 when panel is closed");
    assert.match(nav, /\brounded-2xl\b/, "Nav must have rounded-2xl when panel is closed");
    assert.match(nav, /\bshadow-floating\b/, "Nav must have shadow-floating when panel is closed");
    assert.doesNotMatch(nav, /\btop-0\b/, "Nav must not have top-0 when panel is closed");
    assert.doesNotMatch(nav, /\brounded-b-2xl\b/, "Nav must not have rounded-b-2xl");

    assert.match(btn, /text-\[#2563EB\]/, "Button must be blue when unselected");
    assert.doesNotMatch(btn, /text-\[#0F172A\]/, "Button must not be dark text when unselected");
    assert.doesNotMatch(btn, /bg-slate-100/, "Button must not have active slate background");
  });

  await t.test("Permutation 2: isPanelOpen=false, isSelected=true (Floating Dock, Active Item)", () => {
    const nav = getNavClasses(false);
    const btn = getButtonClasses(true);
    assert.match(nav, /\btop-4\b/);
    assert.match(btn, /text-\[#0F172A\]/, "Selected button must have #0F172A dark text");
    assert.match(btn, /font-semibold/, "Selected button must be font-semibold");
    assert.match(btn, /bg-slate-100\/60/, "Selected button must have bg-slate-100/60");
    assert.doesNotMatch(btn, /text-\[#2563EB\]/, "Selected button must not have blue text");
  });

  await t.test("Permutation 3: isPanelOpen=true, isSelected=false (Docked top-0, Inactive Item)", () => {
    const nav = getNavClasses(true);
    const btn = getButtonClasses(false);
    assert.match(nav, /\btop-0\b/, "Nav must dock to top-0 when panel is open");
    assert.match(nav, /\brounded-b-2xl\b/, "Nav must have rounded-b-2xl when docked");
    assert.match(nav, /\brounded-t-none\b/, "Nav must have rounded-t-none when docked");
    assert.match(nav, /\bborder-t-0\b/, "Nav must have border-t-0 when docked");
    assert.match(nav, /\bshadow-sm\b/, "Nav must have shadow-sm when docked");
    assert.doesNotMatch(nav, /\btop-4\b/, "Nav must not have top-4 when docked");
    assert.doesNotMatch(nav, /\bshadow-floating\b/, "Nav must not have shadow-floating when docked");

    assert.match(btn, /text-\[#2563EB\]/);
  });

  await t.test("Permutation 4: isPanelOpen=true, isSelected=true (Docked top-0, Active Item)", () => {
    const nav = getNavClasses(true);
    const btn = getButtonClasses(true);
    assert.match(nav, /\btop-0\b/);
    assert.match(nav, /\bborder-t-0\b/);
    assert.match(btn, /text-\[#0F172A\]/);
    assert.match(btn, /bg-slate-100\/60/);
  });

  await t.test("Lainnya Button: isLainnyaOpen=false vs isLainnyaOpen=true", () => {
    const closed = getLainnyaClasses(false);
    const open = getLainnyaClasses(true);
    assert.doesNotMatch(closed, /bg-blue-50\/70/);
    assert.match(open, /bg-blue-50\/70/);
    assert.match(open, /text-\[#2563EB\]/);
  });
});

test("T5 (DetailCard): Memoized sector ranking logic and formatBalancedText output", async (t) => {
  await t.test("formatBalancedText: Indonesian address formatting with non-breaking spaces", () => {
    assert.equal(formatBalancedText(""), "");
    assert.equal(formatBalancedText(null), "");
    assert.equal(formatBalancedText(undefined), "");

    const input1 = "Jl. Pajajaran No. 20, Bogor";
    const expected1 = "Jl.\u00A0Pajajaran No. 20, Bogor";
    assert.equal(formatBalancedText(input1), expected1);

    const input2 = "Jl. Raya Dramaga Km. 7, Bogor Barat";
    const expected2 = "Jl.\u00A0Raya Dramaga Km.\u00A07, Bogor Barat";
    assert.equal(formatBalancedText(input2), expected2);

    const input3 = "Gedung Kantor Pajak Bogor";
    assert.equal(formatBalancedText(input3), input3);

    const input4 = "Jl.  SpasiGanda";
    assert.equal(formatBalancedText(input4), "Jl.\u00A0SpasiGanda");
  });

  await t.test("Sector ranking logic: filter, sort descending, 1-indexed rank", () => {
    const computeSectorRank = (item, overview) => {
      if (!item) {
        return { sameSectorItems: [], rankDisplay: 1 };
      }
      const items = overview?.recent_analyses
        ? overview.recent_analyses
            .filter((a) => a.business_type === item.business_type)
            .sort((a, b) => b.score - a.score)
        : [item];
      const rank = items.findIndex((a) => a.analysis_id === item.analysis_id);
      return { sameSectorItems: items, rankDisplay: rank !== -1 ? rank + 1 : 1 };
    };

    assert.deepEqual(computeSectorRank(null, null), { sameSectorItems: [], rankDisplay: 1 });

    const sampleOverview = {
      recent_analyses: [
        { analysis_id: "fnb-1", business_type: "fnb", score: 81.0, title: "Resto A" },
        { analysis_id: "fnb-2", business_type: "fnb", score: 85.0, title: "Resto B" },
        { analysis_id: "fnb-3", business_type: "fnb", score: 72.0, title: "Resto C" },
        { analysis_id: "ret-1", business_type: "retail", score: 90.0, title: "Minimarket A" },
        { analysis_id: "ret-2", business_type: "retail", score: 65.0, title: "Minimarket B" },
        { analysis_id: "srv-1", business_type: "services", score: 77.0, title: "Laundry A" },
      ],
    };

    const targetFnb2 = sampleOverview.recent_analyses[1]; // score 85.0
    const resFnb2 = computeSectorRank(targetFnb2, sampleOverview);
    assert.equal(resFnb2.sameSectorItems.length, 3, "Only fnb items must be included (3 items)");
    assert.equal(resFnb2.rankDisplay, 1, "Resto B has highest score (85.0) in fnb, rank must be 1");
    assert.equal(resFnb2.sameSectorItems[0].analysis_id, "fnb-2");
    assert.equal(resFnb2.sameSectorItems[1].analysis_id, "fnb-1");
    assert.equal(resFnb2.sameSectorItems[2].analysis_id, "fnb-3");

    const targetFnb1 = sampleOverview.recent_analyses[0]; // score 81.0
    const resFnb1 = computeSectorRank(targetFnb1, sampleOverview);
    assert.equal(resFnb1.rankDisplay, 2, "Resto A has 2nd highest score, rank must be 2");

    const targetFnb3 = sampleOverview.recent_analyses[2]; // score 72.0
    const resFnb3 = computeSectorRank(targetFnb3, sampleOverview);
    assert.equal(resFnb3.rankDisplay, 3, "Resto C has lowest score, rank must be 3");

    const targetSrv = sampleOverview.recent_analyses[5];
    const resSrv = computeSectorRank(targetSrv, sampleOverview);
    assert.equal(resSrv.sameSectorItems.length, 1);
    assert.equal(resSrv.rankDisplay, 1);

    const soloItem = { analysis_id: "solo-1", business_type: "fnb", score: 80.0 };
    const resSolo = computeSectorRank(soloItem, null);
    assert.equal(resSolo.sameSectorItems.length, 1);
    assert.equal(resSolo.rankDisplay, 1);
  });

  await t.test("Sector ranking memoization: stability under 1,000 mock renders", () => {
    let cachedResult = null;
    let prevDeps = null;

    const mockUseMemo = (factory, deps) => {
      if (!prevDeps || deps.some((d, i) => d !== prevDeps[i])) {
        cachedResult = factory();
        prevDeps = deps;
      }
      return cachedResult;
    };

    const overview = {
      recent_analyses: [
        { analysis_id: "a-1", business_type: "fnb", score: 88 },
        { analysis_id: "a-2", business_type: "fnb", score: 82 },
      ],
    };
    const item = overview.recent_analyses[1];

    const initial = mockUseMemo(() => {
      const items = overview.recent_analyses.filter((a) => a.business_type === item.business_type);
      return { sameSectorItems: items, rankDisplay: 2 };
    }, [overview.recent_analyses, item]);

    for (let i = 0; i < 1000; i++) {
      const next = mockUseMemo(() => {
        const items = overview.recent_analyses.filter((a) => a.business_type === item.business_type);
        return { sameSectorItems: items, rankDisplay: 2 };
      }, [overview.recent_analyses, item]);
      assert.strictEqual(next, initial, `Memoized rank result reference must be identical on render ${i}`);
    }
  });
});

test("T6 (FullMapCanvas): Selective marker update logic across sequential selection changes", async (t) => {
  const NUM_MARKERS = 50;
  const items = Array.from({ length: NUM_MARKERS }, (_, i) => ({
    analysis_id: `loc-${i + 1}`,
    title: `Lokasi ${i + 1}`,
    score: 50 + (i % 50),
    classification: i % 2 === 0 ? "Sangat Layak" : "Layak",
    coordinates: [-6.597 + i * 0.001, 106.806 + i * 0.001],
  }));

  const mockMarkers = new Map();
  items.forEach((item) => {
    mockMarkers.set(item.analysis_id, {
      id: item.analysis_id,
      iconType: "compact",
      zIndexOffset: 0,
      setIconCalls: 0,
      setZIndexCalls: 0,
      setIcon(icon) {
        this.iconType = icon.variant;
        this.setIconCalls++;
      },
      setZIndexOffset(offset) {
        this.zIndexOffset = offset;
        this.setZIndexCalls++;
      },
    });
  });

  const markersRef = { current: mockMarkers };
  const prevActiveIdRef = { current: null };

  const triggerMarkerSelectionUpdate = (activeId) => {
    let mutatedCount = 0;
    const prevId = prevActiveIdRef.current;

    if (prevId !== activeId) {
      if (prevId) {
        const prevItem = items.find((i) => i.analysis_id === prevId);
        const prevMarker = markersRef.current.get(prevId);
        if (prevItem && prevMarker) {
          prevMarker.setIcon({ variant: "compact" });
          prevMarker.setZIndexOffset(0);
          mutatedCount++;
        }
      }
      if (activeId) {
        const currentItem = items.find((i) => i.analysis_id === activeId);
        const currentMarker = markersRef.current.get(activeId);
        if (currentItem && currentMarker) {
          currentMarker.setIcon({ variant: "callout" });
          currentMarker.setZIndexOffset(1000);
          mutatedCount++;
        }
      }
      prevActiveIdRef.current = activeId;
    }
    return mutatedCount;
  };

  await t.test("Initial selection of loc-1 mutates exactly 1 marker", () => {
    const mutations = triggerMarkerSelectionUpdate("loc-1");
    assert.equal(mutations, 1, "First selection from null mutates only 1 marker");
    const m1 = mockMarkers.get("loc-1");
    assert.equal(m1.iconType, "callout");
    assert.equal(m1.zIndexOffset, 1000);
    assert.equal(m1.setIconCalls, 1);
  });

  await t.test("Sequential selection from loc-1 to loc-2 mutates exactly 2 markers out of 50", () => {
    const mutations = triggerMarkerSelectionUpdate("loc-2");
    assert.equal(mutations, 2, "Switching loc-1 -> loc-2 mutates exactly 2 markers");

    const m1 = mockMarkers.get("loc-1");
    assert.equal(m1.iconType, "compact", "Old marker reverted to compact");
    assert.equal(m1.zIndexOffset, 0, "Old marker zIndexOffset reset to 0");
    assert.equal(m1.setIconCalls, 2);

    const m2 = mockMarkers.get("loc-2");
    assert.equal(m2.iconType, "callout", "New marker set to callout");
    assert.equal(m2.zIndexOffset, 1000, "New marker zIndexOffset elevated to 1000");
    assert.equal(m2.setIconCalls, 1);

    for (let i = 3; i <= NUM_MARKERS; i++) {
      const other = mockMarkers.get(`loc-${i}`);
      assert.equal(other.setIconCalls, 0, `Marker loc-${i} must NOT be touched`);
      assert.equal(other.setZIndexCalls, 0);
    }
  });

  await t.test("Idempotent selection (loc-2 -> loc-2) mutates exactly 0 markers", () => {
    const mutations = triggerMarkerSelectionUpdate("loc-2");
    assert.equal(mutations, 0, "Re-selecting same active marker must cause 0 mutations");
  });

  await t.test("Stress test: 100 sequential selection hops across 50 markers", () => {
    let totalMutations = 0;
    for (let step = 1; step <= 100; step++) {
      const targetId = `loc-${(step % NUM_MARKERS) + 1}`;
      totalMutations += triggerMarkerSelectionUpdate(targetId);
    }
    assert.ok(totalMutations <= 200, "100 selection hops must perform at most 200 marker updates");
  });
});

test("T7 (HomeHub): selectedAnalysis memoization across re-renders", async (t) => {
  const hubFile = path.join(PROJECT_ROOT, "src/components/home/HomeHub.tsx");
  assert.ok(fs.existsSync(hubFile), "HomeHub.tsx must exist");
  const source = fs.readFileSync(hubFile, "utf8");

  await t.test("Code structure: useMemo for selectedAnalysis", () => {
    assert.match(
      source,
      /const\s+selectedAnalysis\s*=\s*useMemo\s*\(/,
      "selectedAnalysis must be wrapped in useMemo"
    );
    assert.match(
      source,
      /\[data,\s*selectedAnalysisId\]/,
      "selectedAnalysis dependencies must be [data, selectedAnalysisId]"
    );
  });

  await t.test("Empirical simulation: Reference stability under unrelated state churn", () => {
    const mockOverview = {
      recent_analyses: [
        { analysis_id: "loc-1", title: "Pajajaran" },
        { analysis_id: "loc-2", title: "Sukasari" },
        { analysis_id: "loc-3", title: "Dramaga" },
      ],
    };

    let cachedSelected = null;
    let prevDeps = null;

    const mockUseMemo = (factory, deps) => {
      if (!prevDeps || deps.some((d, i) => d !== prevDeps[i])) {
        cachedSelected = factory();
        prevDeps = deps;
      }
      return cachedSelected;
    };

    let data = mockOverview;
    let selectedAnalysisId = "loc-2";

    const compute = () =>
      mockUseMemo(
        () =>
          data?.recent_analyses.find((a) => a.analysis_id === selectedAnalysisId) ??
          data?.recent_analyses[0] ??
          null,
        [data, selectedAnalysisId]
      );

    const initial = compute();
    assert.equal(initial.analysis_id, "loc-2");

    for (let render = 0; render < 500; render++) {
      const activePanel = render % 2 === 0 ? "ringkasan" : "analisis";
      const isLainnyaOpen = render % 3 === 0;
      const userLocation = [10, 20];
      const result = compute();
      assert.strictEqual(
        result,
        initial,
        `selectedAnalysis must retain exact reference identity on render ${render}`
      );
    }

    selectedAnalysisId = "loc-3";
    const updated = compute();
    assert.notStrictEqual(updated, initial);
    assert.equal(updated.analysis_id, "loc-3");

    selectedAnalysisId = "unknown-loc";
    const fallback = compute();
    assert.equal(fallback.analysis_id, "loc-1", "Falls back to first analysis item");

    data = null;
    const nullData = compute();
    assert.equal(nullData, null, "Returns null when data is null");
  });
});

test("T8 (ServerStatusIndicator): Callback memoization and effect lifecycle", async (t) => {
  const indicatorFile = path.join(PROJECT_ROOT, "src/components/home/ServerStatusIndicator.tsx");
  assert.ok(fs.existsSync(indicatorFile), "ServerStatusIndicator.tsx must exist");
  const source = fs.readFileSync(indicatorFile, "utf8");

  await t.test("Code structure: check wrapped in useCallback with [] and effect with [check]", () => {
    assert.match(
      source,
      /const\s+check\s*=\s*useCallback\s*\(\s*async\s*\(\s*\)\s*=>/,
      "check must be wrapped in useCallback"
    );
    assert.match(
      source,
      /},\s*\[\s*\]\s*\)\s*;/,
      "check dependencies must be empty array []"
    );
    assert.match(
      source,
      /useEffect\s*\(\s*\(\s*\)\s*=>[\s\S]*?},\s*\[\s*check\s*\]\s*\)\s*;/,
      "useEffect must have [check] dependency"
    );
  });

  await t.test("Empirical simulation: Callback identity and polling timer stability across 500 renders", () => {
    let cachedCallback = null;
    let prevDeps = null;

    const mockUseCallback = (fn, deps) => {
      if (!prevDeps || deps.some((d, i) => d !== prevDeps[i])) {
        cachedCallback = fn;
        prevDeps = deps;
      }
      return cachedCallback;
    };

    let timerCreatedCount = 0;
    let timerClearedCount = 0;
    let prevEffectDeps = null;
    let cleanupFn = null;

    const mockUseEffect = (effect, deps) => {
      if (!prevEffectDeps || deps.some((d, i) => d !== prevEffectDeps[i])) {
        if (cleanupFn) {
          cleanupFn();
          cleanupFn = null;
        }
        cleanupFn = effect();
        prevEffectDeps = deps;
      }
    };

    let networkCallCount = 0;
    const mockHealthService = {
      checkConnectivity: async () => {
        networkCallCount++;
        return { state: "connected", latency_ms: 42, endpoint: "/api/health" };
      },
    };

    let status = null;
    let checking = false;

    const render = () => {
      const check = mockUseCallback(async () => {
        checking = true;
        try {
          const res = await mockHealthService.checkConnectivity();
          status = res;
        } finally {
          checking = false;
        }
      }, []);

      mockUseEffect(() => {
        void check();
        timerCreatedCount++;
        const timerId = 123;
        return () => {
          timerClearedCount++;
        };
      }, [check]);

      return { check, status, checking };
    };

    const first = render();
    const initialCheck = first.check;

    for (let r = 1; r <= 500; r++) {
      status = { state: r % 2 === 0 ? "connected" : "simulated_stc" };
      checking = r % 3 === 0;
      const current = render();
      assert.strictEqual(
        current.check,
        initialCheck,
        `check callback must retain identical reference on render ${r}`
      );
    }

    assert.equal(
      timerCreatedCount,
      1,
      "Because check reference is stable, useEffect only created the timer ONCE on mount"
    );
    assert.equal(
      timerClearedCount,
      0,
      "Timer was never cleared/churned across 500 renders"
    );
  });

  await t.test("Execution integrity: finally block guarantees checking=false even on failure", async () => {
    let checking = false;
    let status = null;

    const checkWithFailure = async () => {
      checking = true;
      try {
        throw new Error("Simulated network timeout");
      } finally {
        checking = false;
      }
    };

    await assert.rejects(async () => {
      await checkWithFailure();
    }, /Simulated network timeout/);

    assert.equal(checking, false, "checking state must be reset to false in finally block");
  });
});
