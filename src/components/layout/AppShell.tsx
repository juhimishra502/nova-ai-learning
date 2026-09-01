"use client";

import type { ReactNode } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { isShellExcluded } from "@/lib/nav";
import { DesktopNav } from "./DesktopNav";
import { MobileNav } from "./MobileNav";
import { NovaWordmark } from "./NovaWordmark";
import { SaveStatus } from "./SaveStatus";
import { AskNovaLauncher } from "@/components/explain/AskNovaLauncher";
import { ImmersiveEffects } from "@/components/worlds/ImmersiveEffects";
import { CinematicPageBackdrop } from "@/components/worlds/CinematicPageBackdrop";
import { ImmersionToggle } from "@/components/worlds/CinematicControls";

const RoamingRobotCatMascot = dynamic(
  () =>
    import("@/components/characters/RoamingRobotCatMascot").then(
      (module) => module.RoamingRobotCatMascot,
    ),
  { ssr: false },
);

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
      <>
        <div className="nova-cinematic-app relative min-h-dvh">
          <WorldBackdrop />
          <div className="relative z-10">{children}</div>
          <SaveStatus />
        </div>
        <RoamingRobotCatMascot />
      </>
    );
  }

  return (
    <div className="nova-cinematic-app relative min-h-dvh">
      <WorldBackdrop />

      <div className="relative z-10 flex min-h-dvh lg:pt-[4.75rem]">
        <DesktopNav />

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile top bar */}
          <header className="nova-glass-panel sticky top-0 z-30 flex items-center justify-between border-b border-border/60 bg-space-900/72 px-gutter py-3 backdrop-blur-xl lg:hidden">
            <NovaWordmark className="text-xl" />
            <ImmersionToggle compact />
          </header>

          {/* Main content — pad the bottom on mobile so the tab bar never overlaps */}
          <main
            id="main-content"
            tabIndex={-1}
            className="nova-content-depth flex-1 pb-24 outline-none lg:pb-0"
          >
            {children}
          </main>
        </div>
      </div>

      <MobileNav />
      <SaveStatus />
      {/* Ambient "ask Nova to explain a concept" helper — available on every
          app-shell page, but not a menu destination. */}
      <AskNovaLauncher />
      <RoamingRobotCatMascot />
    </div>
  );
}

/** The active film set follows the learner through every route. */
function WorldBackdrop() {
  return (
    <>
      <CinematicPageBackdrop />
      <ImmersiveEffects />
    </>
  );
}
