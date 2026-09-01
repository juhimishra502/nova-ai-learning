import { createElement, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type CardTone = "default" | "cyan" | "purple";

export type CardProps = HTMLAttributes<HTMLElement> & {
  tone?: CardTone;
  /** Adds hover lift + glow — use for cards that are also links/buttons. */
  interactive?: boolean;
  /** Set false to remove inner padding (e.g. for full-bleed media on top). */
  padded?: boolean;
  as?: "div" | "article" | "section" | "li";
};

const toneRing: Record<CardTone, string> = {
  default: "ring-border",
  cyan: "ring-cyan-400/40",
  purple: "ring-purple-400/40",
};

const toneGlow: Record<CardTone, string> = {
  default: "hover:shadow-raised hover:ring-border-strong",
  cyan: "hover:shadow-glow-cyan",
  purple: "hover:shadow-glow-purple",
};

export function Card({
  tone = "default",
  interactive = false,
  padded = true,
  as: Tag = "div",
  className,
  children,
  ...props
}: CardProps) {
  // createElement avoids React 19's impossible prop intersection when a JSX
  // intrinsic tag is selected from a union (div | article | section | li).
  return createElement(
    Tag,
    {
      className: cn(
        "nova-3d-surface rounded-card bg-surface/72 shadow-card ring-1 backdrop-blur-xl",
        padded && "p-5 sm:p-6",
        toneRing[tone],
        interactive &&
          "transition-[transform,box-shadow] duration-[var(--duration-base)] ease-[var(--ease-out)] hover:[transform:translateY(-4px)_translateZ(18px)_rotateX(0.8deg)]",
        interactive && toneGlow[tone],
        className,
      ),
      ...props,
    },
    children,
  );
}

export function CardHeader({
  title,
  eyebrow,
  action,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-start justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-cyan-300">
            {eyebrow}
          </p>
        ) : null}
        <h3 className="text-h3 text-ink">{title}</h3>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
