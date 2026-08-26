"use client";

import { useParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { CaseStudyView } from "@/components/creations/CaseStudyView";
import { useAppState } from "@/lib/data/AppStateProvider";
import { buildCaseStudy } from "@/lib/creations/caseStudy";
import { bandForAge } from "@/lib/data/bands";

/**
 * Chrome-free print view for ONE creation. Renders locally only — no navigation,
 * no parent PIN data, no other learner's data, and no network request. Uses the
 * browser print dialog (never a server PDF).
 */
export default function CreationPrintPage() {
  const params = useParams<{ id: string }>();
  const { state, hydrated } = useAppState();

  if (!hydrated) {
    return <div role="status" className="p-8 text-ink-muted">Preparing print view…</div>;
  }

  const learner = state.learners.find((l) => l.id === state.activeLearnerId) ?? null;
  const artifact = state.artifacts.find((a) => a.id === params.id) ?? null;
  const owned = artifact && learner && artifact.learnerId === learner.id;

  if (!owned || !artifact || !learner) {
    return (
      <div className="mx-auto max-w-2xl p-8 text-center">
        <h1 className="text-h2 text-ink">Creation not available</h1>
        <p className="mt-2 text-ink-muted">This creation isn&apos;t available for the current learner.</p>
      </div>
    );
  }

  const band = bandForAge(learner.age);
  const study = buildCaseStudy(artifact, state.evidence, learner.id);

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between gap-4 print:hidden">
        <p className="font-display text-h3 text-ink">Nova · Creation case study</p>
        <Button onClick={() => window.print()} leadingIcon="🖨️">Print or save as PDF</Button>
      </div>

      <header className="mb-6">
        <h1 className="font-display text-h1 text-ink">{artifact.title}</h1>
        <p className="text-sm text-ink-muted">
          {learner.displayName} · {study.missionName} · {new Date(study.createdAt).toLocaleDateString()}
        </p>
      </header>

      <CaseStudyView artifact={artifact} study={study} band={band} print />

      <p className="mt-8 text-xs text-ink-faint print:mt-4">
        Local demo · private to the learner. No public sharing.
      </p>
    </div>
  );
}
