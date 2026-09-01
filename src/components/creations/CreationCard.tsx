import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { FrostclawPreview } from "@/components/missions/frostclaw/FrostclawPreview";
import { MoonlightPosterPreview } from "@/components/missions/prompt-quest/MoonlightPosterPreview";
import { finalPosterResult } from "@/lib/mission/prompt-quest/artifact";
import { getMission } from "@/lib/content/missions";
import type { CreationArtifact, ThinkingPower } from "@/lib/data/types";

export type CreationType = "creature" | "poster" | "classifier" | "creation";

export function creationType(a: CreationArtifact): CreationType {
  if (a.frostclaw) return "creature";
  if (a.promptQuest) return "poster";
  if (a.classifier) return "classifier";
  return "creation";
}

const TYPE_LABEL: Record<CreationType, string> = {
  creature: "Creature",
  poster: "Poster",
  classifier: "AI model",
  creation: "Creation",
};

/**
 * A reusable portfolio card. Shows the deterministic artifact preview, title,
 * type, date, mission, ONE learner-authorship statement ("You created…"), and
 * the Thinking Powers practised. Learner authorship is visually distinct from
 * the AI/simulator contribution; it never claims the AI created the work.
 */
export function CreationCard({
  artifact,
  thinkingPowers = [],
}: {
  artifact: CreationArtifact;
  /** Powers observed for this artifact's mission (labels only). */
  thinkingPowers?: ThinkingPower[];
}) {
  const type = creationType(artifact);
  const mission = getMission(artifact.missionId);
  const missionName = artifact.classifier
    ? "AI Classifier Studio"
    : (mission?.variants.studio.displayTitle ?? artifact.missionId);
  // One concise "You …" authorship statement from the learner's own change.
  const authorship = `You created and changed this yourself — ${artifact.learnerChanges}`;

  return (
    <Card as="li" padded={false} interactive tone={type === "poster" ? "purple" : "cyan"} className="flex flex-col">
      <div className="rounded-t-card bg-space-900/50 p-4">
        {artifact.frostclaw ? (
          <FrostclawPreview creature={artifact.frostclaw.creature} showLabel={false} />
        ) : artifact.promptQuest ? (
          <MoonlightPosterPreview result={finalPosterResult(artifact.promptQuest)} />
        ) : artifact.classifier ? (
          <div className="grid h-32 grid-cols-2 gap-3" aria-label="Classifier labels">
            {artifact.classifier.labels.map((label) => (
              <div
                key={label.id}
                className="grid place-items-center rounded-field text-center ring-1 ring-white/15"
                style={{ backgroundColor: `${label.color}22` }}
              >
                <span>
                  <span className="block text-3xl" aria-hidden>{label.icon}</span>
                  <span className="mt-1 block text-sm font-semibold text-ink">{label.name}</span>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid h-32 place-items-center text-5xl" aria-hidden="true">🎨</div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-h3 text-ink">{artifact.title}</h3>
          <Badge tone={type === "poster" ? "purple" : "cyan"}>{TYPE_LABEL[type]}</Badge>
        </div>
        <p className="mt-1 text-xs text-ink-faint">
          {missionName} · {new Date(artifact.createdAt).toLocaleDateString()}
        </p>

        {/* Learner authorship — visually distinct from the AI contribution. */}
        <p className="mt-3 rounded-field bg-cyan-400/10 p-2 text-sm text-cyan-100 ring-1 ring-cyan-400/20">
          🧑‍🚀 {authorship}
        </p>

        {thinkingPowers.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {thinkingPowers.map((p) => (
              <Badge key={p.id} tone="neutral">{p.label}</Badge>
            ))}
          </div>
        ) : null}

        <div className="mt-auto pt-4">
          <a
            href={`/creations/${artifact.id}`}
            className="font-display font-semibold text-cyan-300 underline underline-offset-4"
          >
            Open →
          </a>
        </div>
      </div>
    </Card>
  );
}
