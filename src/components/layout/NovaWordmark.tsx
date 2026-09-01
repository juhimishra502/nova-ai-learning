import Link from "next/link";
import { cn } from "@/lib/cn";

/** The NOVA wordmark — a link back to Home, with a small orbiting spark. */
export function NovaWordmark({
  className,
  href = "/home",
}: {
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 font-display text-2xl font-bold tracking-[-0.045em]",
        className,
      )}
      aria-label="Nova home"
    >
      <span
        aria-hidden="true"
        className="grid h-9 w-9 place-items-center rounded-[0.65rem] border border-white/20 bg-gradient-to-br from-cyan-400 to-purple-500 text-lg shadow-glow-cyan"
      >
        ✦
      </span>
      <span className="bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent">
        NOVA
      </span>
    </Link>
  );
}
