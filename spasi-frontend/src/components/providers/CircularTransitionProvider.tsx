"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { useRouter, usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

export interface TransitionOptions {
  direction?: "forward" | "reverse";
  targetSelector?: string;
}

interface CircularTransitionContextType {
  navigateWithCircle: (
    href: string,
    origin: { x: number; y: number },
    options?: TransitionOptions
  ) => void;
  isTransitioning: boolean;
}

const CircularTransitionContext = createContext<CircularTransitionContextType>({
  navigateWithCircle: () => {},
  isTransitioning: false,
});

export function useCircularTransition() {
  return useContext(CircularTransitionContext);
}

type TransitionPhase =
  | "idle"
  | "forward-expand"
  | "forward-fade"
  | "reverse-expand"
  | "reverse-contract";

export function CircularTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [transitionState, setTransitionState] = useState<{
    active: boolean;
    phase: TransitionPhase;
    originX: number;
    originY: number;
    targetX: number;
    targetY: number;
    targetSelector?: string;
  }>({
    active: false,
    phase: "idle",
    originX: 0,
    originY: 0,
    targetX: 0,
    targetY: 0,
  });

  const previousPathRef = useRef(pathname);
  const isRouteReadyRef = useRef(false);
  const isExpansionDoneRef = useRef(false);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearNavTimer = useCallback(() => {
    if (navTimerRef.current !== null) {
      clearTimeout(navTimerRef.current);
      navTimerRef.current = null;
    }
  }, []);

  const resetTransition = useCallback(() => {
    clearNavTimer();
    isRouteReadyRef.current = false;
    isExpansionDoneRef.current = false;
    setTransitionState({
      active: false,
      phase: "idle",
      originX: 0,
      originY: 0,
      targetX: 0,
      targetY: 0,
    });
  }, [clearNavTimer]);

  const checkAndProceed = useCallback(() => {
    if (!isExpansionDoneRef.current || !isRouteReadyRef.current) {
      return;
    }

    setTransitionState((prev) => {
      if (prev.phase === "forward-expand") {
        return { ...prev, phase: "forward-fade" };
      }
      if (prev.phase === "reverse-expand") {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            let tx = prev.originX;
            let ty = prev.originY;
            const selector = prev.targetSelector || "#navbar-logo";
            const el = document.querySelector(selector);
            if (el) {
              const rect = el.getBoundingClientRect();
              tx = rect.left + rect.width / 2;
              ty = rect.top + rect.height / 2;
            }
            setTransitionState((curr) => ({
              ...curr,
              targetX: tx,
              targetY: ty,
              phase: "reverse-contract",
            }));
          });
        });
        return prev;
      }
      return prev;
    });
  }, []);

  const navigateWithCircle = useCallback(
    (
      href: string,
      origin: { x: number; y: number },
      options?: TransitionOptions
    ) => {
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        router.push(href);
        return;
      }

      if (transitionState.active) return;

      clearNavTimer();
      isRouteReadyRef.current = false;
      isExpansionDoneRef.current = false;
      const direction = options?.direction || "forward";

      if (direction === "reverse") {
        setTransitionState({
          active: true,
          phase: "reverse-expand",
          originX: origin.x,
          originY: origin.y,
          targetX: origin.x,
          targetY: origin.y,
          targetSelector: options?.targetSelector || "#navbar-logo",
        });

        navTimerRef.current = setTimeout(() => {
          router.push(href);
        }, 360);
      } else {
        setTransitionState({
          active: true,
          phase: "forward-expand",
          originX: origin.x,
          originY: origin.y,
          targetX: origin.x,
          targetY: origin.y,
        });

        navTimerRef.current = setTimeout(() => {
          router.push(href);
        }, 460);
      }
    },
    [router, transitionState.active, clearNavTimer]
  );

  useEffect(() => {
    if (!transitionState.active) {
      previousPathRef.current = pathname;
      return;
    }

    if (previousPathRef.current !== pathname) {
      previousPathRef.current = pathname;
      isRouteReadyRef.current = true;
      checkAndProceed();
    }
  }, [pathname, transitionState.active, checkAndProceed]);

  useEffect(() => {
    if (!transitionState.active) return;
    const safetyTimer = setTimeout(() => {
      resetTransition();
    }, 3500);

    return () => clearTimeout(safetyTimer);
  }, [transitionState.active, resetTransition]);

  useEffect(() => {
    return () => clearNavTimer();
  }, [clearNavTimer]);

  const contextValue = useMemo(
    () => ({
      navigateWithCircle,
      isTransitioning: transitionState.active,
    }),
    [navigateWithCircle, transitionState.active]
  );

  const originAt = `${Math.round(transitionState.originX)}px ${Math.round(transitionState.originY)}px`;
  const targetAt = `${Math.round(transitionState.targetX)}px ${Math.round(transitionState.targetY)}px`;

  return (
    <CircularTransitionContext.Provider value={contextValue}>
      {children}

      <AnimatePresence>
        {transitionState.active && (
          <div
            className={`fixed inset-0 z-[9999] overflow-hidden ${
              transitionState.phase === "forward-fade"
                ? "pointer-events-none"
                : "pointer-events-auto"
            }`}
            aria-hidden="true"
          >
            {transitionState.phase === "forward-expand" && (
              <motion.div
                key="forward-expand"
                initial={{ clipPath: `circle(0% at ${originAt})` }}
                animate={{ clipPath: `circle(150% at ${originAt})` }}
                transition={{
                  duration: 0.65,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onAnimationComplete={() => {
                  isExpansionDoneRef.current = true;
                  checkAndProceed();
                }}
                className="fixed inset-0 bg-white"
              />
            )}

            {transitionState.phase === "forward-fade" && (
              <motion.div
                key="forward-fade"
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                exit={{ opacity: 0 }}
                transition={{
                  duration: 0.28,
                  ease: "easeOut",
                }}
                onAnimationComplete={resetTransition}
                className="fixed inset-0 bg-white"
                style={{ willChange: "opacity" }}
              />
            )}

            {transitionState.phase === "reverse-expand" && (
              <motion.div
                key="reverse-expand"
                initial={{ clipPath: `circle(0% at ${originAt})` }}
                animate={{ clipPath: `circle(150% at ${originAt})` }}
                transition={{
                  duration: 0.55,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onAnimationComplete={() => {
                  isExpansionDoneRef.current = true;
                  checkAndProceed();
                }}
                className="fixed inset-0 bg-white"
              />
            )}

            {transitionState.phase === "reverse-contract" && (
              <motion.div
                key="reverse-contract"
                initial={{ clipPath: `circle(150% at ${targetAt})` }}
                animate={{ clipPath: `circle(0% at ${targetAt})` }}
                transition={{
                  duration: 0.65,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onAnimationComplete={resetTransition}
                className="fixed inset-0 bg-white"
              />
            )}
          </div>
        )}
      </AnimatePresence>
    </CircularTransitionContext.Provider>
  );
}
