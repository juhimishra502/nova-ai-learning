import Link from "next/link";
import type { NavItem as NavItemType } from "@/lib/nav";
import { cn } from "@/lib/cn";

export type NavItemVariant = "sidebar" | "tab";

export type NavItemProps = {
  item: NavItemType;
  active: boolean;
  variant?: NavItemVariant;
};

/**
 * A single navigation destination. Presentational — the active state is
 * computed by the parent nav (which reads the pathname) and passed in.
 */
export function NavItem({ item, active, variant = "sidebar" }: NavItemProps) {
  const isSidebar = variant === "sidebar";

  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "nova-nav-tab group relative flex items-center font-display font-semibold transition duration-[var(--duration-base)]",
        isSidebar
          ? "min-h-touch gap-3 rounded-[0.7rem] px-4 text-base"
          : "min-h-touch min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-[0.65rem] px-1 py-1 text-[0.7rem]",
        active
          ? "bg-primary/10 text-cyan-300 ring-1 ring-primary/20"
          : "text-ink-muted hover:bg-space-800/70 hover:text-ink",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "leading-none",
          isSidebar ? "text-xl" : "text-xl",
          active && "drop-shadow-[0_0_10px_rgba(238,240,242,0.42)]",
        )}
      >
        {item.icon}
      </span>
      <span
        className={cn(
          isSidebar ? "" : "min-w-0 max-w-full text-center leading-tight",
        )}
      >
        {item.label}
      </span>
    </Link>
  );
}
