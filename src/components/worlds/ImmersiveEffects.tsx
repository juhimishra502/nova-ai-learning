"use client";

import { useEffect } from "react";
import { useWorld } from "@/components/worlds/WorldProvider";

/**
 * Coordinates the non-WebGL layers of Nova's immersive mode. The 3D scene is
 * rendered separately; this adds responsive lighting, parallax and optional
 * device haptics without intercepting any user input.
 */
export function ImmersiveEffects() {
  const { immersiveEnabled, prefersReducedMotion } = useWorld();
  const active = immersiveEnabled && !prefersReducedMotion;

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-immersive", immersiveEnabled ? "true" : "false");

    if (!active) {
      root.style.removeProperty("--nova-pointer-x");
      root.style.removeProperty("--nova-pointer-y");
      root.style.removeProperty("--nova-shift-x");
      root.style.removeProperty("--nova-shift-y");
      root.style.removeProperty("--nova-scroll-shift");
      return;
    }

    let frame = 0;
    const updatePointer = (event: PointerEvent) => {
      window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        const nx = event.clientX / Math.max(1, window.innerWidth) - 0.5;
        const ny = event.clientY / Math.max(1, window.innerHeight) - 0.5;
        root.style.setProperty("--nova-pointer-x", `${event.clientX}px`);
        root.style.setProperty("--nova-pointer-y", `${event.clientY}px`);
        root.style.setProperty("--nova-shift-x", `${nx * 18}px`);
        root.style.setProperty("--nova-shift-y", `${ny * 14}px`);
      });
    };
    const updateScroll = () => {
      root.style.setProperty(
        "--nova-scroll-shift",
        `${-Math.min(window.scrollY * 0.018, 28)}px`,
      );
    };
    const provideHaptic = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest("button, a, [role='button']")) return;
      try {
        navigator.vibrate?.(8);
      } catch {
        /* Haptics are an optional enhancement and may be unavailable. */
      }
    };

    window.addEventListener("pointermove", updatePointer, { passive: true });
    window.addEventListener("scroll", updateScroll, { passive: true });
    document.addEventListener("click", provideHaptic, { passive: true });
    updateScroll();

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", updatePointer);
      window.removeEventListener("scroll", updateScroll);
      document.removeEventListener("click", provideHaptic);
    };
  }, [active, immersiveEnabled]);

  return (
    <div
      aria-hidden="true"
      className="nova-depth-lens pointer-events-none fixed inset-0 z-[1]"
    />
  );
}
