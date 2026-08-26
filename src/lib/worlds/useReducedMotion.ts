"use client";

import { useEffect, useState } from "react";

/**
 * Tracks the OS `prefers-reduced-motion` setting reactively. SSR-safe: starts
 * `false`, then syncs on mount and on change. When true, all crew animation
 * loops must be stopped (a static pose is shown instead).
 */
export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  return reduced;
}
