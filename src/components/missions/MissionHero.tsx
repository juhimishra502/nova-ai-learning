import Link from "next/link";
import type { Recommendation } from "@/lib/content/recommend";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { buttonClasses } from "@/components/ui/Button";
import { MissionArt } from "./MissionArt";

const SUPPORT_STYLE_LABEL: Record<string, string> = {
  guided: "Guided support",
  standard: "Standard support",
  challenge: "Challenge support",
};

/** The single primary recommended mission, presented prominently. */
export function MissionHero({
  rec,
  cta,
}: {
  rec: Recommendation;
  cta?: { label: string; href: string };
}) {
  const { mission, band } = rec;
  const actionLabel =
    cta?.label ?? (rec.playable ? "Start mission" : "Preview mission");
  const actionHref = cta?.href ?? mission.route;
  return (
    <Card
      tone={mission.visualTheme.accent}
      padded={false}
      className="group overflow-hidden"
    >
      <div className="grid md:grid-cols-[1.08fr_0.92fr]">
        <div className="min-h-[15rem] md:h-full">
          <MissionArt
            motif={mission.visualTheme.motif}
            band={band}
            icon={mission.visualTheme.icon}
            gradientFrom={mission.visualTheme.gradientFrom}
            gradientTo={mission.visualTheme.gradientTo}
            className="h-full rounded-t-card md:rounded-l-card md:rounded-tr-none"
          />
        </div>

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="cyan">
              Primary sequence
            </Badge>
            {rec.availability === "available" ? (
              <Badge tone="success">Available</Badge>
            ) : (
              <Badge tone="neutral">Coming soon</Badge>
            )}
          </div>

          <h2 className="mt-5 text-h2 text-ink">{rec.title}</h2>
          <p className="mt-2 text-sm font-semibold uppercase tracking-[0.08em] text-cyan-300">{rec.reason}</p>

          <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-ink-faint">Learning goal</dt>
              <dd className="mt-0.5 text-ink">{rec.learningObjective}</dd>
            </div>
            <div>
              <dt className="text-ink-faint">Estimated time</dt>
              <dd className="mt-0.5 text-ink">{rec.estimatedTimeLabel}</dd>
            </div>
            <div>
              <dt className="text-ink-faint">Support style</dt>
              <dd className="mt-0.5 text-ink">
                {SUPPORT_STYLE_LABEL[rec.supportLevel] ?? rec.supportLevel}
              </dd>
            </div>
            <div>
              <dt className="text-ink-faint">Entry path</dt>
              <dd className="mt-0.5 text-ink">{rec.entryLabel}</dd>
            </div>
          </dl>

          <div className="mt-6">
            {rec.availability === "available" ? (
              <Link
                href={actionHref}
                className={buttonClasses("primary", "lg", false)}
              >
                {actionLabel}
                <span aria-hidden="true">→</span>
              </Link>
            ) : (
              <button
                type="button"
                disabled
                aria-disabled="true"
                className={buttonClasses("secondary", "lg", false)}
              >
                Coming soon
              </button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
