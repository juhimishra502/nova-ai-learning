import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

type BadgeTone = "cyan" | "purple" | "success" | "warning" | "neutral";

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  icon?: ReactNode;
};

const tones: Record<BadgeTone, string> = {
  cyan: "bg-cyan-400/15 text-cyan-300 ring-cyan-400/30",
  purple: "bg-purple-400/15 text-purple-300 ring-purple-400/30",
  success: "bg-success/15 text-success ring-success/30",
  warning: "bg-warning/15 text-warning ring-warning/30",
  neutral: "bg-white/5 text-ink-muted ring-border",
};

export function Badge({
  tone = "cyan",
  icon,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-sm font-semibold ring-1",
        tones[tone],
        className,
      )}
      {...props}
    >
      {icon ? (
        <span aria-hidden="true" className="leading-none">
          {icon}
        </span>
      ) : null}
      {children}
    </span>
  );
}
