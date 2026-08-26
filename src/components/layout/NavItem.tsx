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
        "group flex items-center font-display font-semibold transition-colors duration-[var(--duration-base)]",
        isSidebar
          ? "min-h-touch gap-3 rounded-field px-4 text-base"
          : "min-h-touch min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-field px-1 py-1 text-[0.7rem]",
        active
          ? "bg-cyan-400/12 text-cyan-300 ring-1 ring-cyan-400/30"
          : "text-ink-muted hover:bg-white/5 hover:text-ink",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "leading-none",
          isSidebar ? "text-xl" : "text-xl",
          active && "drop-shadow-[0_0_10px_rgba(34,211,238,0.6)]",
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
