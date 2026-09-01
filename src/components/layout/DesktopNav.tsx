"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NovaWordmark } from "./NovaWordmark";
import { PRIMARY_NAV_ITEMS, isActivePath } from "@/lib/nav";
import { cn } from "@/lib/cn";
import {
  ImmersionToggle,
  WorldSwitcher,
} from "@/components/worlds/CinematicControls";

/**
 * Compact editorial desktop header. Product destinations stay visible while
 * the learner's visual world can be changed without leaving the page.
 */
export function DesktopNav() {
  const pathname = usePathname();

  return (
    <header className="nova-topbar fixed inset-x-0 top-0 z-40 hidden h-[4.75rem] border-b border-border/55 bg-space-900/76 backdrop-blur-2xl lg:block">
      <div className="mx-auto flex h-full w-full max-w-[92rem] items-center gap-5 px-6">
        <NovaWordmark className="shrink-0 rounded-field text-xl focus-visible:ring-2 focus-visible:ring-focus" />

        <nav aria-label="Primary" className="min-w-0 flex-1">
          <ul className="flex items-center justify-center gap-0.5 xl:gap-1.5">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "nova-nav-tab group relative inline-flex min-h-touch items-center gap-2 rounded-[0.7rem] px-2.5 text-xs font-semibold transition xl:px-3.5 xl:text-sm",
                      active
                        ? "bg-primary/10 text-ink ring-1 ring-primary/20"
                        : "text-ink-muted hover:bg-space-800/70 hover:text-ink",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "hidden text-base leading-none transition duration-300 xl:inline",
                        active ? "text-cyan-300" : "text-ink-faint group-hover:text-ink",
                      )}
                    >
                      {item.icon}
                    </span>
                    {item.label}
                    {active ? (
                      <span className="absolute inset-x-3 -bottom-px h-px bg-primary shadow-[0_0_12px_var(--color-primary)]" />
                    ) : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <WorldSwitcher />
          <ImmersionToggle />
          <Link
            href="/parent"
            className="inline-flex min-h-touch items-center rounded-[0.8rem] border border-border bg-space-850/78 px-3 text-xs font-semibold text-ink shadow-sm backdrop-blur-2xl transition hover:border-primary/45 hover:bg-space-700/80 xl:px-4 xl:text-sm"
          >
            Parent
          </Link>
        </div>
      </div>
    </header>
  );
}
