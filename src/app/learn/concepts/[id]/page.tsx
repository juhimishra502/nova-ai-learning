"use client";

import { useParams } from "next/navigation";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { useAppState } from "@/lib/data/AppStateProvider";
import {
  getConcept,
  MISSION_REGISTRY,
  deriveConceptState,
  CONCEPTS,
  type ConceptId,
  type ConceptState,
} from "@/lib/curriculum";

const STATE_LABEL: Record<ConceptState, string> = {
  not_started: "Not started",
  explored: "Explored",
  practiced: "Practiced",
  demonstrated: "Demonstrated",
};

export default function ConceptPage() {
  const params = useParams();
  const id = String(params.id);
  const concept = getConcept(id);
  const { state, hydrated } = useAppState();

  if (!concept) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <h1 className="text-h1 text-ink">Concept not found</h1>
          <ButtonLink href="/learn/map" className="mt-4">Back to the map</ButtonLink>
        </Card>
      </PageContainer>
    );
  }

  const learner = hydrated ? state.learners.find((l) => l.id === state.activeLearnerId) ?? null : null;
  const conceptState: ConceptState = learner
    ? deriveConceptState(concept.id, state.curriculumEvidence.filter((e) => e.learnerId === learner.id))
    : "not_started";

  const relatedAvailable = concept.relatedMissions
    .map((mid) => MISSION_REGISTRY[mid])
    .filter((m) => m && m.status === "available");

  return (
    <PageContainer width="narrow">
      <PageHeader eyebrow="Concept" title={concept.title} subtitle={concept.objective} />

      <Card className="mb-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ink-muted">Your progress</span>
          <Badge tone="neutral">{STATE_LABEL[conceptState]}</Badge>
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          Progress is derived from what you did — not a score. &ldquo;Demonstrated&rdquo; just means a required action exists.
          You can revisit this concept any time.
        </p>
      </Card>

      <Card className="mb-4">
        <h2 className="font-display text-h3 text-ink">What counts as demonstrating this</h2>
        <p className="mt-1 text-ink-muted">{concept.observableEvidence}</p>
        {concept.prerequisite ? (
          <p className="mt-2 text-sm text-ink-faint">Suggested first: {CONCEPTS[concept.prerequisite as ConceptId].title} (not required — nothing is locked).</p>
        ) : null}
      </Card>

      <section aria-label="Related missions">
        <h2 className="mb-2 text-h2 text-ink">Missions for this concept</h2>
        {relatedAvailable.length > 0 ? (
          <ul className="grid gap-3">
            {relatedAvailable.map((m) => (
              <li key={m.missionId}>
                <Card>
                  <h3 className="font-display text-ink">{m.presentationVariants.studio.title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">{m.learningObjective}</p>
                  <ButtonLink href={m.route} className="mt-3">Start</ButtonLink>
                </Card>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-ink-muted">Missions for this concept are coming soon.</p>
        )}
      </section>

      <ButtonLink href="/learn/map" variant="ghost" className="mt-6">Back to the map</ButtonLink>
    </PageContainer>
  );
}
