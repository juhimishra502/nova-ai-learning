"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isShellExcluded } from "@/lib/nav";
import { DesktopNav } from "./DesktopNav";
import { MobileNav } from "./MobileNav";
import { NovaWordmark } from "./NovaWordmark";
import { SaveStatus } from "./SaveStatus";

/**
 * The application shell: a world-synced animated background, the desktop
 * sidebar, the mobile top bar + bottom tab bar, and the main content area.
 *
 * Full-bleed flows (e.g. /setup) opt out of the chrome and render children
 * directly, so first-time setup can own the whole screen.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const bare = isShellExcluded(pathname);

  if (bare) {
    return (
      <div className="relative min-h-dvh">
        <WorldBackdrop />
        <div className="relative z-10">{children}</div>
        <SaveStatus />
      </div>
    );
  }

  return (
    <div className="relative min-h-dvh">
      <WorldBackdrop />

      <div className="relative z-10 flex min-h-dvh">
        <DesktopNav />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile top bar */}
          <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border/60 bg-space-900/80 px-gutter py-3 backdrop-blur-md lg:hidden">
            <NovaWordmark className="text-xl" />
          </header>

          {/* Main content — pad the bottom on mobile so the tab bar never overlaps */}
          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 pb-24 outline-none lg:pb-0"
          >
            {children}
          </main>
        </div>
      </div>

      <MobileNav />
      <SaveStatus />
    </div>
  );
}

/** Decorative, non-interactive starfield. Motion is disabled under
 *  prefers-reduced-motion (see globals.css). */
function Starfield() {
  return (
    <div
      aria-hidden="true"
      className="nova-starfield nova-animate-twinkle pointer-events-none fixed inset-0 z-0 opacity-70"
    />
  );
}

/** Layered behind every route. CSS keys the motif off the active data-world. */
function WorldBackdrop() {
  return (
    <>
      <div
        aria-hidden="true"
        className="nova-world-backdrop pointer-events-none fixed inset-0 z-0"
      />
      <div
        aria-hidden="true"
        className="nova-world-motif pointer-events-none fixed inset-0 z-0"
      />
      <Starfield />
    </>
  );
}
