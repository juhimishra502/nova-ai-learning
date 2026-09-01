"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PageContainer } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { MissionHero } from "@/components/missions/MissionHero";
import { MissionCard } from "@/components/missions/MissionCard";
import { ThinkingPowersSummary } from "@/components/missions/ThinkingPowersSummary";
import { TuneRecommendationsPanel } from "@/components/missions/TuneRecommendationsPanel";
import { WhatParentModeShows } from "@/components/parent/WhatParentModeShows";
import { WorldExperience } from "@/components/worlds/WorldExperience";
import { useAppState } from "@/lib/data/AppStateProvider";
import { personalize } from "@/lib/data/personalize";
import { recommendMissions } from "@/lib/content/recommend";
import { bandForAge, BAND_LABELS } from "@/lib/data/bands";
import { localDateKey } from "@/lib/data/util";
import { STAGE_TITLES as FROSTCLAW_STAGES } from "@/lib/mission/frostclaw/constants";
import { STAGE_TITLES as PQ_STAGES } from "@/lib/mission/prompt-quest/constants";

/** Missions that are actually playable, with their CTA labels. */
const PLAYABLE_MISSIONS: Record<
  string,
  { href: string; startLabel: string; continueLabel: string }
> = {
  "frostclaw-creature-lab": {
    href: "/create/frostclaw",
    startLabel: "Start mission",
    continueLabel: "Continue mission",
  },
  "moonlight-market-prompt-quest": {
    href: "/adventures/prompt-quest",
    startLabel: "Start adventure",
    continueLabel: "Continue adventure",
  },
};
import {
  PROJECT_FORMAT_LABELS,
} from "@/lib/data/constants";
import type { LearnerProfile } from "@/lib/data/types";

export default function HomePage() {
  const {
    state,
    hydrated,
    selectActiveLearner,
    getThinkingPowers,
    getStreak,
  } = useAppState();
  const [tuneOpen, setTuneOpen] = useState(false);
  const [savedNote, setSavedNote] = useState(false);

  // Do not render personalized content before hydration.
  if (!hydrated) {
    return (
      <PageContainer>
        <div
          role="status"
          aria-live="polite"
          className="flex flex-col items-center justify-center gap-4 py-24 text-ink-muted"
        >
          <span aria-hidden="true" className="nova-animate-float text-5xl">
            🪐
          </span>
          <span className="font-display text-lg">Loading your Nova…</span>
        </div>
      </PageContainer>
    );
  }

  const learner =
    state.learners.find((l) => l.id === state.activeLearnerId) ?? null;

  // No active learner -> friendly message, link to profile selection.
  if (!learner) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <span aria-hidden="true" className="text-5xl">
            👋
          </span>
          <h1 className="mt-4 text-h1 text-ink">No learner selected yet</h1>
          <p className="mt-3 text-ink-muted">
            Choose who&apos;s learning to see a home tuned just for them.
          </p>
          <div className="mt-8">
            <ButtonLink href="/" leadingIcon="🧑‍🚀">
              Choose a profile
            </ButtonLink>
          </div>
        </Card>
      </PageContainer>
    );
  }

  return (
    <Home
      learner={learner}
      learners={state.learners}
      onSwitch={(id) => selectActiveLearner(id)}
      powers={getThinkingPowers(learner.id)}
      streak={getStreak(learner.id)}
      completedActivities={state.completedActivities}
      artifacts={state.artifacts}
      domainProgress={state.domainProgress}
      sessions={state.sessions}
      hasParent={learner.parentId != null || state.parents.length > 0}
      tuneOpen={tuneOpen}
      setTuneOpen={setTuneOpen}
      savedNote={savedNote}
      onSaved={() => {
        setSavedNote(true);
        window.setTimeout(() => setSavedNote(false), 4000);
      }}
    />
  );
}

function Home({
  learner,
  learners,
  onSwitch,
  powers,
  streak,
  completedActivities,
  artifacts,
  domainProgress,
  sessions,
  hasParent,
  tuneOpen,
  setTuneOpen,
  savedNote,
  onSaved,
}: {
  learner: LearnerProfile;
  learners: LearnerProfile[];
  onSwitch: (id: string) => void;
  powers: ReturnType<ReturnType<typeof useAppState>["getThinkingPowers"]>;
  streak: number;
  completedActivities: ReturnType<typeof useAppState>["state"]["completedActivities"];
  artifacts: ReturnType<typeof useAppState>["state"]["artifacts"];
  domainProgress: ReturnType<typeof useAppState>["state"]["domainProgress"];
  sessions: ReturnType<typeof useAppState>["state"]["sessions"];
  hasParent: boolean;
  tuneOpen: boolean;
  setTuneOpen: (v: boolean) => void;
  savedNote: boolean;
  onSaved: () => void;
}) {
  const band = bandForAge(learner.age);
  const decision = useMemo(
    () => personalize({ learner, domain: "ai-awareness" }),
    [learner],
  );
  const rec = useMemo(
    () =>
      recommendMissions({
        learner,
        decision,
        domainProgress,
        completedActivities,
        artifacts,
      }),
    [learner, decision, domainProgress, completedActivities, artifacts],
  );

  const myArtifacts = artifacts.filter((a) => a.learnerId === learner.id);
  const todayKey = localDateKey(new Date());
  const todayCount = completedActivities.filter(
    (a) =>
      a.learnerId === learner.id &&
      localDateKey(new Date(a.completedAt)) === todayKey,
  ).length;

  const secondary = rec.ranked.slice(1, 4);
  const showTryNew =
    rec.trySomethingNew &&
    rec.trySomethingNew.mission.id !== rec.primary?.mission.id;

  const mascotHigh = decision.mascotPresence === "high";

  // Session state for this learner drives each playable mission's CTA +
  // Continue card. Only this learner's sessions are ever considered.
  const mySessions = sessions.filter((s) => s.learnerId === learner.id);
  function missionSessions(missionId: string) {
    return mySessions.filter((s) => s.missionId === missionId);
  }
  function ctaFor(missionId: string) {
    const meta = PLAYABLE_MISSIONS[missionId];
    if (!meta) return undefined;
    const ms = missionSessions(missionId);
    const active = ms.some((s) => s.status === "in-progress");
    const completed = ms.some((s) => s.status === "completed");
    return {
      href: meta.href,
      label: active ? meta.continueLabel : completed ? "Try again" : meta.startLabel,
    };
  }
  const activeFrostclaw = missionSessions("frostclaw-creature-lab").find(
    (s) => s.status === "in-progress" && s.frostclaw,
  );
  const activePromptQuest = missionSessions("moonlight-market-prompt-quest").find(
    (s) => s.status === "in-progress" && s.promptQuest,
  );

  return (
    <PageContainer>
      {/* Greeting + profile switcher */}
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
            {BAND_LABELS[band]} mode
          </p>
          <h1 className="mt-1 text-h1 text-ink">
            Hi {learner.displayName}! 👋
          </h1>
          {mascotHigh ? (
            <p className="mt-2 text-lg text-ink-muted">
              🦊 Nova&apos;s here to help — but you always get the first idea.
            </p>
          ) : (
            <p className="mt-2 text-ink-muted">
              {band === "maker-lab"
                ? "Your workspace. Pick a brief and build."
                : "Pick something to build — you lead, Nova follows."}
            </p>
          )}
        </div>

        <div className="flex flex-col items-start gap-3 sm:items-end">
          <ProfileSwitcher
            learners={learners}
            activeId={learner.id}
            onSwitch={onSwitch}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setTuneOpen(true)}>
              ⚙️ Tune my recommendations
            </Button>
            {hasParent ? (
              <ButtonLink href="/parent" variant="ghost" size="sm">
                🛡️ Parent Mode
              </ButtonLink>
            ) : null}
          </div>
        </div>
      </header>

      <div className="mb-6">
        <WorldExperience variant="home" />
      </div>

      <Card
        tone="purple"
        className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-purple-300">
            Your idea, built live
          </p>
          <h2 className="mt-1 text-h2 text-ink">Create your own 3D universe</h2>
          <p className="mt-2 max-w-2xl text-ink-muted">
            Choose the hero, look, companion, and challenge. Watch every choice
            change the animated character.
          </p>
        </div>
        <ButtonLink
          href="/create/world-builder"
          size="lg"
          trailingIcon="→"
          className="shrink-0"
        >
          Start building
        </ButtonLink>
      </Card>

      {savedNote ? (
        <div
          role="status"
          className="mb-4 rounded-field bg-success/12 p-3 font-semibold text-success ring-1 ring-success/30"
        >
          Saved ✓ Your recommendations are updated.
        </div>
      ) : null}

      {/* Daily goal + streak */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <Card tone="cyan">
          <div className="flex items-center justify-between">
            <h2 className="text-h3 text-ink">Today</h2>
            <Badge tone="cyan">{todayCount} done today</Badge>
          </div>
          <div className="mt-4">
            <ProgressBar
              value={todayCount > 0 ? 1 : 0}
              max={1}
              tone="cyan"
              label="First activity of the day"
            />
          </div>
          <p className="mt-3 text-sm text-ink-muted">
            Daily goal: {learner.preferences.dailyGoalMinutes} min{" "}
            <span className="text-ink-faint">(estimate — no timer yet)</span>.
            {todayCount === 0
              ? " Whenever you're ready."
              : " Nice — you've started today."}
          </p>
        </Card>

        <Card tone="purple">
          <div className="flex items-center justify-between">
            <h2 className="text-h3 text-ink">Streak</h2>
            <Badge tone="warning" icon="🔥">
              {streak} {streak === 1 ? "day" : "days"}
            </Badge>
          </div>
          <p className="mt-4 text-ink-muted">
            {streak === 0
              ? "Finish a mission or adventure to start a streak. No pressure — it waits for you."
              : `You've learned ${streak} day${streak === 1 ? "" : "s"} in a row. Keep it going when you like.`}
          </p>
        </Card>
      </div>

      {/* Primary mission hero */}
      {rec.primary ? (
        <section className="mb-8">
          <h2 className="mb-3 text-h2 text-ink">Your next mission</h2>
          <MissionHero rec={rec.primary} cta={ctaFor(rec.primary.mission.id)} />
        </section>
      ) : null}

      {/* Continue current project */}
      <section className="mb-8">
        <h2 className="mb-3 text-h2 text-ink">Continue a project</h2>
        {activeFrostclaw?.frostclaw || activePromptQuest?.promptQuest ? (
          <div className="grid gap-3">
            {activeFrostclaw?.frostclaw ? (
              <ContinueCard
                icon="❄️"
                title="Frostclaw Creature Lab"
                stage={FROSTCLAW_STAGES[activeFrostclaw.frostclaw.stage]}
                href="/create/frostclaw"
              />
            ) : null}
            {activePromptQuest?.promptQuest ? (
              <ContinueCard
                icon="🌙"
                title="Moonlight Market Prompt Quest"
                stage={PQ_STAGES[activePromptQuest.promptQuest.stage]}
                href="/adventures/prompt-quest"
              />
            ) : null}
          </div>
        ) : (
          <Card>
            <p className="text-ink-muted">
              No project in progress yet. When you start a mission, you can pick
              it back up right here.
            </p>
          </Card>
        )}
      </section>

      {/* Recommended missions */}
      {secondary.length > 0 ? (
        <section className="mb-8">
          <h2 className="mb-3 text-h2 text-ink">Recommended for you</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {secondary.map((r) => (
              <MissionCard key={r.mission.id} rec={r} cta={ctaFor(r.mission.id)} />
            ))}
          </ul>
        </section>
      ) : null}

      {/* Try something new */}
      {showTryNew && rec.trySomethingNew ? (
        <section className="mb-8">
          <h2 className="mb-3 text-h2 text-ink">Try something new ✨</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <MissionCard rec={rec.trySomethingNew} cta={ctaFor(rec.trySomethingNew.mission.id)} />
          </ul>
        </section>
      ) : null}

      {/* Thinking Powers */}
      <section className="mb-8">
        <h2 className="mb-1 text-h2 text-ink">Your Thinking Powers</h2>
        <p className="mb-3 text-ink-muted">
          These show habits you&apos;ve practised — never scores or rankings.
        </p>
        <ThinkingPowersSummary powers={powers} />
      </section>

      {/* Recent creations */}
      <section className="mb-4">
        <h2 className="mb-3 text-h2 text-ink">Recent creations</h2>
        {myArtifacts.length > 0 ? (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {myArtifacts
              .slice()
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, 6)
              .map((a) => (
                <Card as="li" key={a.id} interactive>
                  <h3 className="text-h3 text-ink">{a.title}</h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    {PROJECT_FORMAT_LABELS[a.format]} ·{" "}
                    {new Date(a.createdAt).toLocaleDateString()}
                  </p>
                  <div className="mt-4">
                    <Link
                      href={`/creations/${a.id}`}
                      className="font-display font-semibold text-cyan-300 underline underline-offset-4"
                    >
                      Open →
                    </Link>
                  </div>
                </Card>
              ))}
          </ul>
        ) : (
          <Card tone="cyan" className="text-center">
            <span aria-hidden="true" className="text-4xl">
              🎨
            </span>
            <p className="mt-3 text-ink">You haven&apos;t made anything yet.</p>
            <p className="mt-1 text-ink-muted">
              Start a mission and your creations will appear here.
            </p>
            <div className="mt-5">
              <ButtonLink href="/missions" variant="secondary">
                Explore missions
              </ButtonLink>
            </div>
          </Card>
        )}
      </section>

      {/* Learner transparency */}
      <section className="mb-4">
        <WhatParentModeShows privateFeedback={learner.accessibility.privateFeedback} />
      </section>

      {tuneOpen ? (
        <TuneRecommendationsPanel
          learner={learner}
          onClose={() => setTuneOpen(false)}
          onSaved={onSaved}
        />
      ) : null}
    </PageContainer>
  );
}

function ContinueCard({
  icon,
  title,
  stage,
  href,
}: {
  icon: string;
  title: string;
  stage: string;
  href: string;
}) {
  return (
    <Card
      tone="cyan"
      className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <p className="font-display text-h3 text-ink">
          <span aria-hidden="true">{icon}</span> {title}
        </p>
        <p className="mt-1 text-ink-muted">In progress · {stage}</p>
      </div>
      <ButtonLink href={href} trailingIcon="→">
        Continue
      </ButtonLink>
    </Card>
  );
}

function ProfileSwitcher({
  learners,
  activeId,
  onSwitch,
}: {
  learners: LearnerProfile[];
  activeId: string;
  onSwitch: (id: string) => void;
}) {
  if (learners.length <= 1) {
    return (
      <Link
        href="/"
        className="text-sm font-semibold text-cyan-300 underline underline-offset-4"
      >
        Manage profiles
      </Link>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <span className="sr-only">Switch learner</span>
      {learners.map((l) => (
        <button
          key={l.id}
          type="button"
          aria-pressed={l.id === activeId}
          aria-label={`Switch to ${l.displayName}`}
          onClick={() => onSwitch(l.id)}
          className={
            "relative grid h-10 w-10 place-items-center rounded-[0.7rem] text-sm font-bold ring-1 outline-none transition focus-visible:ring-2 focus-visible:ring-cyan-400 " +
            (l.id === activeId
              ? "bg-cyan-400/16 text-cyan-300 ring-2 ring-cyan-400"
              : "bg-space-850/72 text-ink-muted ring-border hover:bg-space-700/72 hover:text-ink")
          }
        >
          <span aria-hidden="true">
            {l.displayName.slice(0, 1).toUpperCase()}
          </span>
          {l.id === activeId ? (
            <span aria-hidden="true" className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-success shadow-[0_0_10px_var(--color-success)]" />
          ) : null}
        </button>
      ))}
    </div>
  );
}
