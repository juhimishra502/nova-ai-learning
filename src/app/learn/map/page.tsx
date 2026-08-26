"use client";

import { useState } from "react";
import Link from "next/link";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { useAppState } from "@/lib/data/AppStateProvider";
import { bandForAge } from "@/lib/data/bands";
import {
  ALL_CONCEPTS,
  CONCEPTS,
  MISSION_REGISTRY,
  deriveAllConceptStates,
  recommendMissions,
  type ConceptId,
  type ConceptState,
  type RecommendedMission,
} from "@/lib/curriculum";
import type { AppState, LearnerProfile } from "@/lib/data/types";

const STATE_LABEL: Record<ConceptState, string> = {
  not_started: "Not started",
  explored: "Explored",
  practiced: "Practiced",
  demonstrated: "Demonstrated",
};
const STATE_TONE: Record<ConceptState, "neutral" | "cyan" | "purple" | "success"> = {
  not_started: "neutral",
  explored: "cyan",
  practiced: "purple",
  demonstrated: "success",
};

function nearestSession(minutes: number | undefined): number {
  if (!minutes) return 30;
  return [15, 30, 45].reduce((best, n) => (Math.abs(n - minutes) < Math.abs(best - minutes) ? n : best), 30);
}

function buildRecommendation(state: AppState, learner: LearnerProfile): RecommendedMission {
  const completed = state.curriculumEvidence
    .filter((e) => e.learnerId === learner.id && e.evidenceType === "mission_completed")
    .map((e) => e.missionId);
  const goal = state.learnerGoals.find((g) => g.learnerId === learner.id)?.conceptId ?? null;
  return recommendMissions({
    learnerId: learner.id,
    supportLevel: learner.defaultSupportLevel,
    interests: learner.interests,
    sessionMinutesPreference: nearestSession(learner.preferences?.dailyGoalMinutes),
    goalConceptId: goal,
    evidence: state.curriculumEvidence,
    recentlyCompletedMissionIds: completed,
  });
}

function RecommendationCard({ rec, kind }: { rec: RecommendedMission; kind: string }) {
  const entry = MISSION_REGISTRY[rec.missionId];
  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-h3 text-ink">{entry.presentationVariants.studio.title}</h3>
        <Badge tone="neutral">{kind}</Badge>
      </div>
      <p className="mt-1 text-ink-muted">{rec.learnerExplanation}</p>
      <p className="mt-1 text-xs text-ink-faint">
        About {rec.estimatedMinutes} min · Support: {rec.supportLevel}
        {rec.matchedInterest ? ` · Theme: ${rec.matchedInterest}` : ""}
      </p>
      <details className="mt-2">
        <summary className="cursor-pointer text-sm text-cyan-300">Why this?</summary>
        <ul className="mt-1 list-disc pl-5 text-sm text-ink-muted">
          {rec.reasonCodes.map((c) => (
            <li key={c}>{c.replace(/-/g, " ")}</li>
          ))}
        </ul>
      </details>
      <ButtonLink href={entry.route} className="mt-4">Start this mission</ButtonLink>
    </Card>
  );
}

export default function LearnMapPage() {
  const { state, hydrated } = useAppState();
  const [dismissed, setDismissed] = useState(false);

  if (!hydrated) {
    return (
      <PageContainer>
        <div role="status" className="py-24 text-center text-ink-muted">Loading your learning map…</div>
      </PageContainer>
    );
  }
  const learner = state.learners.find((l) => l.id === state.activeLearnerId) ?? null;
  if (!learner) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <h1 className="text-h1 text-ink">Choose a learner</h1>
          <p className="mt-2 text-ink-muted">The learning map belongs to a learner profile.</p>
          <ButtonLink href="/" className="mt-4">Go to start</ButtonLink>
        </Card>
      </PageContainer>
    );
  }

  const band = bandForAge(learner.age);
  const states = deriveAllConceptStates(learner.id, state.curriculumEvidence);
  const counts = { explored: 0, practiced: 0, demonstrated: 0 };
  for (const s of Object.values(states)) {
    if (s === "explored") counts.explored += 1;
    if (s === "practiced") counts.practiced += 1;
    if (s === "demonstrated") counts.demonstrated += 1;
  }
  const rec = buildRecommendation(state, learner);

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Learning map"
        title="Your AI-learning journey"
        subtitle="Concepts, missions, and what to try next. No grades, no rankings — just what you've done."
      />

      <div className="mb-6 grid gap-3 sm:grid-cols-3">
        <Card><p className="text-sm text-ink-muted">Explored</p><p className="font-display text-h3 text-ink">{counts.explored}</p></Card>
        <Card><p className="text-sm text-ink-muted">Practiced</p><p className="font-display text-h3 text-ink">{counts.practiced}</p></Card>
        <Card><p className="text-sm text-ink-muted">Demonstrated</p><p className="font-display text-h3 text-ink">{counts.demonstrated}</p></Card>
      </div>

      {!dismissed ? (
        <section aria-label="Recommended missions" className="mb-8">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-h2 text-ink">Recommended for you</h2>
            <button type="button" onClick={() => setDismissed(true)} className="text-sm text-ink-muted underline underline-offset-4">
              Dismiss
            </button>
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <RecommendationCard rec={rec} kind="Recommended next" />
            {rec.alternatives.map((alt, i) => (
              <RecommendationCard key={alt.missionId} rec={alt} kind={i === 0 ? "Creative alternative" : "Review & practice"} />
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-faint">
            You choose — nothing is locked. Dismissing this never blocks a mission. Set a goal in{" "}
            <Link href="/settings/learning" className="text-cyan-300 underline">learning settings</Link>.
          </p>
        </section>
      ) : (
        <p className="mb-8 text-sm text-ink-muted">
          Recommendations hidden. <button type="button" onClick={() => setDismissed(false)} className="text-cyan-300 underline">Show again</button>
        </p>
      )}

      <section aria-label="Concepts">
        <h2 className="mb-3 text-h2 text-ink">Concepts</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ALL_CONCEPTS.map((c) => {
            const st = states[c.id as ConceptId];
            const playable = c.status === "available";
            return (
              <li key={c.id}>
                <Link href={`/learn/concepts/${c.id}`} className="block rounded-card outline-none focus-visible:ring-2 focus-visible:ring-cyan-400">
                  <Card interactive>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-ink">{CONCEPTS[c.id].title}</h3>
                      <Badge tone={STATE_TONE[st]}>{STATE_LABEL[st]}</Badge>
                    </div>
                    <p className="mt-1 text-sm text-ink-muted">{c.objective}</p>
                    <p className="mt-1 text-xs text-ink-faint">
                      {playable ? "Playable now" : c.status === "preview" ? "Preview" : "Planned"} · ~{c.estimatedMinutes} min · {band} presentation
                    </p>
                  </Card>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </PageContainer>
  );
}
