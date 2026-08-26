import type { ReactNode } from "react";
import Link from "next/link";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export type RoutePlaceholderProps = {
  eyebrow: string;
  title: string;
  subtitle: string;
  /** Bullet list of what this route will do in a later chunk. */
  comingUp?: string[];
  /** Optional secondary "back" style link. */
  backHref?: string;
  backLabel?: string;
  children?: ReactNode;
};

/**
 * Consistent scaffold for Chunk-1 route placeholders. Each real route will
 * replace this with its feature UI in a later chunk; for now it renders the
 * design system so every route is visibly styled, responsive, and reachable.
 */
export function RoutePlaceholder({
  eyebrow,
  title,
  subtitle,
  comingUp,
  backHref,
  backLabel,
  children,
}: RoutePlaceholderProps) {
  return (
    <PageContainer>
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        subtitle={subtitle}
        actions={<Badge tone="purple">Coming soon</Badge>}
      />

      {children}

      {comingUp && comingUp.length > 0 ? (
        <Card tone="cyan" className="mt-2">
          <h2 className="text-h3 text-ink">What lands here next</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {comingUp.map((item) => (
              <li key={item} className="flex items-start gap-3 text-ink-muted">
                <span aria-hidden="true" className="mt-0.5 text-cyan-300">
                  ◆
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      {backHref ? (
        <div className="mt-8">
          <Link
            href={backHref}
            className="inline-flex min-h-touch items-center gap-2 rounded-pill bg-surface-raised px-6 font-display font-semibold text-ink ring-1 ring-border transition-colors hover:bg-surface-hover hover:ring-border-strong"
          >
            <span aria-hidden="true">←</span>
            {backLabel ?? "Back"}
          </Link>
        </div>
      ) : null}
    </PageContainer>
  );
}
