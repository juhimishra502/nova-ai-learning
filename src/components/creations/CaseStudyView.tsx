import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { FrostclawPreview } from "@/components/missions/frostclaw/FrostclawPreview";
import { MoonlightPosterPreview } from "@/components/missions/prompt-quest/MoonlightPosterPreview";
import { finalPosterResult } from "@/lib/mission/prompt-quest/artifact";
import type { PresentationBand } from "@/lib/data/constants";
import type { CreationArtifact } from "@/lib/data/types";
import type { CaseStudy } from "@/lib/creations/caseStudy";

function ArtifactPreview({ artifact, size }: { artifact: CreationArtifact; size: string }) {
  if (artifact.frostclaw) return <FrostclawPreview creature={artifact.frostclaw.creature} className={size} />;
  if (artifact.promptQuest) return <MoonlightPosterPreview result={finalPosterResult(artifact.promptQuest)} className={size} />;
  if (artifact.classifier) {
    return (
      <div className={`mx-auto grid grid-cols-2 gap-3 ${size}`} aria-label="Saved classifier labels">
        {artifact.classifier.labels.map((label) => (
          <div key={label.id} className="rounded-card p-5 text-center ring-1 ring-border" style={{ backgroundColor: `${label.color}22` }}>
            <span className="text-4xl" aria-hidden>{label.icon}</span>
            <p className="mt-2 font-display font-semibold text-ink">{label.name}</p>
          </div>
        ))}
      </div>
    );
  }
  return <div className="grid h-40 place-items-center text-6xl" aria-hidden="true">🎨</div>;
}

/**
 * The ten-part creation case study, shared by the detail page and the print
 * view. Presentation adapts by band (Discovery = large + short, Studio =
 * medium, Maker Lab = portfolio framing); the stored artifact is identical.
 * `print` renders a plain, chrome-free layout.
 */
export function CaseStudyView({
  artifact,
  study,
  band,
  print = false,
}: {
  artifact: CreationArtifact;
  study: CaseStudy;
  band: PresentationBand;
  print?: boolean;
}) {
  const Wrap = print ? PlainSection : CardSection;
  const previewSize = band === "discovery" ? "max-w-md mx-auto" : "max-w-sm mx-auto";

  return (
    <div className="flex flex-col gap-5" data-band={band}>
      {band === "maker-lab" && !print ? (
        <p className="text-sm text-ink-muted">
          Portfolio project · {study.missionName} · requirements, decisions, test
          results, and reflection.
        </p>
      ) : null}

      {/* 1. Final Creation */}
      <Wrap n={1} title="Final creation">
        <ArtifactPreview artifact={artifact} size={previewSize} />
        <p className="mt-2 text-center font-display text-h3 text-ink">{study.title}</p>
        <p className="text-center text-xs text-ink-faint">
          {study.missionName} · {new Date(study.createdAt).toLocaleDateString()}
        </p>
      </Wrap>

      <div className={print ? "" : "grid gap-4 sm:grid-cols-2"}>
        <Wrap n={2} title="My first idea"><Text v={study.firstIdea} /></Wrap>
        <Wrap n={3} title="My decisions"><List v={study.decisions} /></Wrap>
      </div>

      <Wrap n={4} title="Nova or simulator contribution" tone="ai">
        <Text v={study.contribution} />
      </Wrap>

      <div className={print ? "" : "grid gap-4 sm:grid-cols-2"}>
        <Wrap n={5} title="What I questioned"><Text v={study.questioned} /></Wrap>
        <Wrap n={6} title="What I tested"><List v={study.tested} /></Wrap>
      </div>

      <Wrap n={7} title="What I changed"><List v={study.changed} /></Wrap>
      <Wrap n={8} title="My final explanation"><Text v={study.finalExplanation} /></Wrap>

      {/* 9. Thinking Trail */}
      <Wrap n={9} title="Thinking Trail">
        <dl className="flex flex-col gap-3">
          <TrailRow label="My first idea" v={study.trail.myFirstIdea} />
          <TrailRow label="My decisions" v={study.trail.myDecisions.join(" · ")} />
          <TrailRow label="Nova's contribution" v={study.trail.novasContribution} />
          <TrailRow label="What I tested" v={study.trail.whatITested.join(" · ")} />
          <TrailRow label="What I changed" v={study.trail.whatIChanged.join(" · ")} />
          <TrailRow label="Why I changed it" v={study.trail.whyIChanged} />
          <TrailRow label="My final explanation" v={study.trail.myFinalExplanation} />
        </dl>
      </Wrap>

      {/* 10. Thinking Powers Practiced */}
      <Wrap n={10} title="Thinking Powers practised">
        {study.thinkingPowers.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {study.thinkingPowers.map((p) => <Badge key={p} tone="cyan">{p}</Badge>)}
          </div>
        ) : (
          <p className="text-ink-muted">Recorded from this creation.</p>
        )}
      </Wrap>
    </div>
  );
}

function CardSection({ n, title, tone, children }: { n: number; title: string; tone?: "ai"; children: React.ReactNode }) {
  return (
    <Card tone={tone === "ai" ? "purple" : "default"} className="h-full">
      <h2 className="font-display text-h3 text-ink">
        <span className="mr-2 text-sm text-ink-faint" aria-hidden="true">{n}.</span>
        {title}
      </h2>
      <div className="mt-2">{children}</div>
    </Card>
  );
}
function PlainSection({ n, title, children }: { n: number; title: string; tone?: "ai"; children: React.ReactNode }) {
  return (
    <section className="border-b border-border/60 pb-3">
      <h2 className="font-display text-lg text-ink">{n}. {title}</h2>
      <div className="mt-1 text-ink-muted">{children}</div>
    </section>
  );
}
function Text({ v }: { v: string }) {
  return <p className="text-ink-muted">{v || "—"}</p>;
}
function List({ v }: { v: string[] }) {
  if (v.length === 0) return <p className="text-ink-muted">—</p>;
  return <ul className="list-disc pl-5 text-ink-muted">{v.map((x, i) => <li key={i}>{x}</li>)}</ul>;
}
function TrailRow({ label, v }: { label: string; v: string }) {
  return (
    <div>
      <dt className="text-sm font-semibold uppercase tracking-wide text-cyan-300">{label}</dt>
      <dd className="mt-0.5 text-ink-muted">{v || "—"}</dd>
    </div>
  );
}
