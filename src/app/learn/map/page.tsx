"use client";

import { useState } from "react";
import Link from "next/link";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { CinematicOptionArt } from "@/components/visuals/CinematicOptionArt";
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

const SUBJECT_WORLDS = [
  { number: "01", image: "/experience/subject-ai.jpg", title: "AI", body: "Models, data and responsible decisions" },
  { number: "02", image: "/experience/subject-maths.jpg", title: "Maths", body: "Patterns, numbers and visual proofs" },
  { number: "03", image: "/experience/subject-science.jpg", title: "Science", body: "Predict, experiment and explain" },
  { number: "04", image: "/experience/subject-humanities.jpg", title: "Humanities", body: "History, geography and systems" },
];

const RECOMMENDATION_VISUAL: Record<string, string> = {
  frostclaw: "/experience/build-world.jpg",
  "prompt-quest": "/experience/thinking-communicator.jpg",
  "fairness-detective": "/experience/thinking-detective.jpg",
  "verification-lab": "/experience/lab-predict.jpg",
};

const CONCEPT_VISUAL: Record<ConceptId, string> = {
  "ai-and-rules": "/experience/subject-ai.jpg",
  "data-and-patterns": "/experience/subject-maths.jpg",
  "prompt-construction": "/experience/thinking-communicator.jpg",
  "generation-and-iteration": "/experience/thinking-improver.jpg",
  "testing-ai-outputs": "/experience/lab-experiment.jpg",
  "bias-and-fairness": "/experience/thinking-detective.jpg",
  "hallucinations-and-verification": "/experience/lab-predict.jpg",
  "privacy-and-responsible-ai": "/experience/subject-ai.jpg",
  "ai-product-design": "/experience/build-classifier.jpg",
  "creative-capstone": "/experience/build-world.jpg",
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
    <Card padded={false} className="group overflow-hidden">
      <CinematicOptionArt
        src={RECOMMENDATION_VISUAL[rec.missionId] ?? "/experience/subject-ai.jpg"}
        className="h-40"
      >
        <div className="flex h-full items-start justify-end p-3">
          <Badge tone="neutral">{kind}</Badge>
        </div>
      </CinematicOptionArt>
      <div className="p-5">
        <div className="flex items-center justify-between gap-2">
        <h3 className="font-display text-h3 text-ink">{entry.presentationVariants.studio.title}</h3>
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
      </div>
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
    <PageContainer width="wide">
      <PageHeader
        eyebrow="Playful learning · Classes 5–12"
        title="Choose what you want to understand"
        subtitle="Explore a subject world, learn through visuals, and build something with the idea. No grades and no rankings."
      />

      <Card tone="cyan" className="mb-7 overflow-hidden">
        <div className="grid items-center gap-7 lg:grid-cols-[0.78fr_1.22fr]">
          <div>
            <Badge tone="purple">CBSE &amp; ICSE concepts</Badge>
            <h2 className="nova-editorial-heading mt-4 text-h1 text-ink">Four worlds to explore</h2>
            <p className="mt-3 max-w-xl text-ink-muted">
              Browse reviewed Maths, Science, History, Geography and AI concepts, then learn each one through a visual explanation.
            </p>
            <ButtonLink href="/learn/explain" trailingIcon="→" className="mt-6">
              Browse the syllabus
            </ButtonLink>
          </div>
          <div className="grid gap-3 sm:grid-cols-2" aria-label="Subject worlds">
            {SUBJECT_WORLDS.map((subject) => (
              <CinematicOptionArt
                key={subject.title}
                src={subject.image}
                className="group h-44 rounded-card ring-1 ring-border/80"
              >
                <div className="flex h-full flex-col justify-between p-4">
                  <span className="w-fit rounded-full border border-primary/45 bg-black/55 px-2.5 py-1 font-mono text-[0.58rem] font-bold tracking-[0.16em] text-white backdrop-blur-md">
                    WORLD {subject.number}
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-semibold text-white">{subject.title}</h3>
                    <p className="mt-1 text-sm text-white/72">{subject.body}</p>
                  </div>
                </div>
              </CinematicOptionArt>
            ))}
          </div>
        </div>
      </Card>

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
                  <Card interactive padded={false} className="group overflow-hidden">
                    <div className="grid sm:grid-cols-[9rem_1fr]">
                      <CinematicOptionArt
                        src={CONCEPT_VISUAL[c.id as ConceptId]}
                        className="h-32 sm:h-full sm:min-h-[8.75rem]"
                        sizes="(min-width: 640px) 144px, 100vw"
                      />
                      <div className="p-4">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-ink">{CONCEPTS[c.id].title}</h3>
                          <Badge tone={STATE_TONE[st]}>{STATE_LABEL[st]}</Badge>
                        </div>
                        <p className="mt-1 text-sm text-ink-muted">{c.objective}</p>
                        <p className="mt-1 text-xs text-ink-faint">
                          {playable ? "Playable now" : c.status === "preview" ? "Preview" : "Planned"} · ~{c.estimatedMinutes} min · {band} presentation
                        </p>
                      </div>
                    </div>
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
