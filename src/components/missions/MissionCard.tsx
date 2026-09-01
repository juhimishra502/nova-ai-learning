import Link from "next/link";
import {
  LEARNING_DOMAIN_LABELS,
  PROJECT_FORMAT_LABELS,
} from "@/lib/data/constants";
import type { Recommendation } from "@/lib/content/recommend";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { MissionArt } from "./MissionArt";

/**
 * A personalized mission card. Presentation density follows the band:
 *  - Discovery: bigger art + text, fewer labels.
 *  - Studio: project-type labels, moderate density.
 *  - Maker Lab: domain + format + entry-path labels, mature density.
 *
 * Availability is labelled honestly: nothing is functional yet, so available
 * missions offer "Preview mission" and coming-soon missions are not playable.
 */
export function MissionCard({
  rec,
  cta,
}: {
  rec: Recommendation;
  /** Overrides the default action label/href (e.g. Continue/Try again). */
  cta?: { label: string; href: string };
}) {
  const { mission, band } = rec;
  const actionLabel =
    cta?.label ?? (rec.playable ? "Start mission" : "Preview mission");
  const actionHref = cta?.href ?? mission.route;
  const isDiscovery = band === "discovery";
  const isMaker = band === "maker-lab";
  const titleSize = isDiscovery ? "text-h2" : "text-h3";

  return (
    <Card
      as="li"
      padded={false}
      interactive
      tone={mission.visualTheme.accent}
      className="group flex flex-col"
    >
      <MissionArt
        motif={mission.visualTheme.motif}
        band={band}
        icon={mission.visualTheme.icon}
        gradientFrom={mission.visualTheme.gradientFrom}
        gradientTo={mission.visualTheme.gradientTo}
      />

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          {rec.availability === "available" ? (
            <Badge tone="success">Available</Badge>
          ) : (
            <Badge tone="neutral">Coming soon</Badge>
          )}
          {rec.isTrySomethingNew ? (
            <Badge tone="purple">
              Try something new
            </Badge>
          ) : null}
          {!isDiscovery ? (
            <Badge tone="cyan">
              {LEARNING_DOMAIN_LABELS[mission.primaryDomain]}
            </Badge>
          ) : null}
        </div>

        <h3 className={cn(titleSize, "text-ink")}>{rec.title}</h3>
        <p className={cn("mt-2 text-ink-muted", isDiscovery && "text-lg")}>
          {rec.description}
        </p>

        {/* Metadata labels — more of them as the band matures. */}
        {!isDiscovery ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {mission.supportedFormats.map((f) => (
              <span
                key={f}
                className="rounded-pill bg-white/5 px-2.5 py-1 text-xs font-semibold text-ink-muted ring-1 ring-border"
              >
                {PROJECT_FORMAT_LABELS[f]}
              </span>
            ))}
            {isMaker ? (
              <span className="rounded-pill bg-white/5 px-2.5 py-1 font-mono text-xs text-cyan-300 ring-1 ring-border">
                {rec.entryLabel}
              </span>
            ) : null}
          </div>
        ) : null}

        <p className="mt-3 text-sm font-semibold text-cyan-300">{rec.reason}</p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-5">
          <span className="text-sm text-ink-muted">
            Duration · {rec.estimatedTimeLabel}
          </span>
          {rec.availability === "available" ? (
            <Link
              href={actionHref}
              className={buttonClasses("primary", "sm", false)}
            >
              {actionLabel}
              <span aria-hidden="true">→</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className={buttonClasses("secondary", "sm", false)}
            >
              Coming soon
            </button>
          )}
        </div>
      </div>
    </Card>
  );
}
