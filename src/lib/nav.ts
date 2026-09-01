/**
 * Central navigation config. Both the mobile and desktop navigation
 * render from this single source of truth so the two stay in sync.
 *
 * Compact typographic marks keep the shell legible without making the
 * product feel like an emoji dashboard.
 */
export type NavItem = {
  href: string;
  label: string;
  icon: string;
  /** Shown in the compact mobile tab bar (kept to the primary destinations). */
  primary?: boolean;
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/home", label: "Home", icon: "⌂", primary: true },
  { href: "/learn/map", label: "Learn", icon: "◫", primary: true },
  { href: "/labs", label: "AI Labs", icon: "◇", primary: true },
  {
    href: "/missions",
    label: "Missions",
    icon: "◎",
    primary: true,
  },
  { href: "/create", label: "Build", icon: "+", primary: true },
  { href: "/creations", label: "My Projects", icon: "□", primary: true },
  // Desktop sidebar only — Parent Mode also has entries on Home and the
  // profile switcher, so it stays out of the compact mobile tab bar.
  { href: "/parent", label: "Parent", icon: "◇", primary: false },
  { href: "/safety", label: "Safety", icon: "△", primary: false },
  { href: "/privacy", label: "Privacy", icon: "◌", primary: false },
  { href: "/about", label: "About", icon: "i", primary: false },
];

export const PRIMARY_NAV_ITEMS = NAV_ITEMS.filter((item) => item.primary);

/**
 * Routes that render outside the main app shell (full-bleed flows such as
 * first-time setup). The shell hides its navigation on these.
 */
export const SHELL_EXCLUDED_PREFIXES = ["/setup"];

export function isShellExcluded(pathname: string): boolean {
  // The public landing/profile gate is a full-bleed introduction, not an
  // authenticated app destination. Showing the learner sidebar here made the
  // first screen feel like a broken dashboard.
  if (pathname === "/") return true;
  // Print views render chrome-free.
  if (pathname.endsWith("/print")) return true;
  return SHELL_EXCLUDED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

/** True when `href` is the active route (exact, or a parent of the pathname). */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
