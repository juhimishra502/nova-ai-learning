"use client";

import { useParams } from "next/navigation";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { CaseStudyView } from "@/components/creations/CaseStudyView";
import { useAppState } from "@/lib/data/AppStateProvider";
import { buildCaseStudy } from "@/lib/creations/caseStudy";
import { bandForAge, BAND_LABELS } from "@/lib/data/bands";

export default function CreationDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { state, hydrated } = useAppState();

  if (!hydrated) {
    return (
      <PageContainer>
        <div role="status" className="py-24 text-center text-ink-muted">
          <span className="font-display text-lg">Loading creation…</span>
        </div>
      </PageContainer>
    );
  }

  const learner = state.learners.find((l) => l.id === state.activeLearnerId) ?? null;
  const artifact = state.artifacts.find((a) => a.id === id) ?? null;
  // Route safety: only the ACTIVE learner's own creation is shown.
  const owned = artifact && learner && artifact.learnerId === learner.id;

  if (!owned || !artifact || !learner) {
    return (
      <PageContainer width="narrow">
        <Card tone="purple" className="text-center">
          <span aria-hidden="true" className="text-5xl">🌌</span>
          <h1 className="mt-4 text-h1 text-ink">Creation not available</h1>
          <p className="mt-3 text-ink-muted">This creation isn&apos;t available for the current learner.</p>
          <div className="mt-8"><ButtonLink href="/creations" variant="secondary">Back to My Creations</ButtonLink></div>
        </Card>
      </PageContainer>
    );
  }

  const band = bandForAge(learner.age);
  const study = buildCaseStudy(artifact, state.evidence, learner.id);

  return (
    <PageContainer>
      <PageHeader
        eyebrow={`${BAND_LABELS[band]} case study`}
        title={artifact.title}
        actions={<Badge tone={study.kind === "poster" ? "purple" : "cyan"}>{study.kind === "poster" ? "Poster" : study.kind === "creature" ? "Creature" : "Creation"}</Badge>}
      />

      <CaseStudyView artifact={artifact} study={study} band={band} />

      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/creations" variant="secondary" leadingIcon="←">Back to My Creations</ButtonLink>
        <ButtonLink href={`/creations/${artifact.id}/print`} variant="ghost">🖨️ Print or save as PDF</ButtonLink>
      </div>
    </PageContainer>
  );
}
