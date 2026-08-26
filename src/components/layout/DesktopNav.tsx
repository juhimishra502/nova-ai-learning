"use client";

import { usePathname } from "next/navigation";
import { NAV_ITEMS, isActivePath } from "@/lib/nav";
import { NavItem } from "./NavItem";
import { NovaWordmark } from "./NovaWordmark";

/**
 * Left sidebar navigation for tablet/desktop (>= lg). Hidden on mobile,
 * where {@link MobileNav} renders a bottom tab bar instead.
 */
export function DesktopNav() {
  const pathname = usePathname();

  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-8 border-r border-border/60 bg-space-900/50 px-4 py-6 backdrop-blur-md lg:flex">
      <div className="px-2">
        <NovaWordmark />
      </div>

      <nav aria-label="Primary" className="flex flex-col gap-1.5">
        {NAV_ITEMS.map((item) => (
          <NavItem
            key={item.href}
            item={item}
            active={isActivePath(pathname, item.href)}
            variant="sidebar"
          />
        ))}
      </nav>

      <p className="mt-auto px-4 text-sm text-ink-faint">
        Nova · AI &amp; tech learning for ages 12–18
      </p>
    </aside>
  );
}
