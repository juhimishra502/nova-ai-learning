"use client";

import { usePathname } from "next/navigation";
import { PRIMARY_NAV_ITEMS, isActivePath } from "@/lib/nav";
import { NavItem } from "./NavItem";

/**
 * Bottom tab bar for mobile (< lg). Fixed to the bottom of the viewport
 * with safe-area padding; the app shell reserves space so content is never
 * hidden behind it.
 */
export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/60 bg-space-900/90 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <ul className="mx-auto flex max-w-xl items-stretch gap-0.5 py-1.5">
        {PRIMARY_NAV_ITEMS.map((item) => (
          <li key={item.href} className="flex min-w-0 flex-1">
            <NavItem
              item={item}
              active={isActivePath(pathname, item.href)}
              variant="tab"
            />
          </li>
        ))}
      </ul>
    </nav>
  );
}
