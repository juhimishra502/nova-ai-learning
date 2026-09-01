import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export type PageContainerProps = {
  children: ReactNode;
  /** Max content width. "default" suits most pages; "narrow" for forms/flows. */
  width?: "default" | "narrow" | "wide";
  className?: string;
};

const widths = {
  narrow: "max-w-2xl",
  default: "max-w-5xl",
  wide: "max-w-7xl",
} as const;

export function PageContainer({
  children,
  width = "default",
  className,
}: PageContainerProps) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-gutter py-section",
        widths[width],
        className,
      )}
    >
      {children}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-cyan-300">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="nova-editorial-heading text-h1 text-ink">{title}</h1>
        {subtitle ? (
          <p className="mt-2 max-w-2xl text-lg text-ink-muted">{subtitle}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 gap-3">{actions}</div> : null}
    </header>
  );
}
