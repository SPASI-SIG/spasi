"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia("(min-width: 1280px)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getSnapshot() {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(min-width: 1280px)").matches;
}

function getServerSnapshot() {
  return true;
}

export function useIsDesktop() {
  const [mounted, setMounted] = useState(false);
  const isDesktop = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return true;
  return isDesktop;
}
