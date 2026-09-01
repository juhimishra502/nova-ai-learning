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
  neutral: "bg-space-800/75 text-ink-muted ring-border",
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
        "inline-flex items-center gap-1.5 rounded-[0.5rem] px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-[0.08em] ring-1 backdrop-blur-xl",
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
