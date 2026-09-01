"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/PageContainer";
import { NovaWordmark } from "@/components/layout/NovaWordmark";
import { WorldExperience } from "@/components/worlds/WorldExperience";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { useAppState } from "@/lib/data/AppStateProvider";
import { useSetupDraft } from "@/components/setup/SetupDraftProvider";
import {
  GUARDIAN_REQUIRED_MESSAGE,
  isValidLearnerAge,
  parseAge,
  requiresGuardian,
} from "@/lib/data/age";
import { bandForAge, BAND_LABELS } from "@/lib/data/bands";
import { AVATAR_EMOJI, type AvatarId } from "@/lib/data/constants";
import type { LearnerProfile } from "@/lib/data/types";
import {
  ImmersionToggle,
  WorldSwitcher,
} from "@/components/worlds/CinematicControls";

export default function LandingPage() {
  const { state, hydrated, selectActiveLearner, resetDemoData, resetShowcaseData } = useAppState();
  const { update, draft } = useSetupDraft();
  const router = useRouter();

  // Do not render setup decisions before hydration completes.
  if (!hydrated) {
    return (
      <LandingFrame>
        <PageContainer width="wide">
          <div
            role="status"
            aria-live="polite"
            className="flex flex-col items-center justify-center gap-4 py-24 text-ink-muted"
          >
            <span aria-hidden="true" className="nova-animate-float text-5xl">
              🪐
            </span>
            <span className="font-display text-lg">Waking up Nova…</span>
          </div>
        </PageContainer>
      </LandingFrame>
    );
  }

  const hasProfiles = state.learners.length > 0;
  const setupInProgress = draft.role !== null && !draft.createdLearnerId;

  return (
    <LandingFrame>
      <PageContainer width="wide" className="pt-5 sm:pt-8">
        {hasProfiles ? (
          <ProfileSwitcher
            learners={state.learners}
            onSelect={(id) => {
              selectActiveLearner(id);
              router.push("/home");
            }}
            onAddLearner={() => {
              update({ role: "learner", age: null });
              router.push("/setup/learner");
            }}
            onParentMode={() => router.push("/parent")}
          />
        ) : (
          <EntryChoices
            setupInProgress={setupInProgress}
            onResume={() =>
              router.push(draft.parentId ? "/setup/learner" : "/setup/parent")
            }
            onLearner={(age) => {
              update({ role: "learner", age });
              if (requiresGuardian(age)) {
                router.push("/setup/parent");
              } else {
                router.push("/setup/learner");
              }
            }}
            onParent={() => {
              update({ role: "parent" });
              router.push("/setup/parent");
            }}
            onDemoFresh={() => {
              resetDemoData();
              router.push("/home");
            }}
            onDemoShowcase={() => {
              resetShowcaseData();
              router.push("/home");
            }}
          />
        )}
      </PageContainer>
    </LandingFrame>
  );
}

function LandingFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="nova-topbar sticky top-0 z-40 border-b border-border/55 bg-space-900/74 backdrop-blur-2xl">
        <div className="mx-auto flex min-h-[4.75rem] w-full max-w-7xl items-center justify-between gap-5 px-gutter">
          <NovaWordmark href="/" className="rounded-field" />
          <nav aria-label="Introduction" className="hidden items-center gap-6 lg:flex">
            <Link href="/learn/map" className="font-display text-sm font-semibold text-ink-muted hover:text-ink">Learn</Link>
            <Link href="/labs" className="font-display text-sm font-semibold text-ink-muted hover:text-ink">AI Labs</Link>
            <Link href="/create" className="font-display text-sm font-semibold text-ink-muted hover:text-ink">Build</Link>
            <Link href="/safety" className="font-display text-sm font-semibold text-ink-muted hover:text-ink">Safety</Link>
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block"><WorldSwitcher /></div>
            <ImmersionToggle compact />
            <ButtonLink href="#main-content" size="sm" trailingIcon="→">Start learning</ButtonLink>
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1}>{children}</main>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function EntryChoices({
  setupInProgress,
  onResume,
  onLearner,
  onParent,
  onDemoFresh,
  onDemoShowcase,
}: {
  setupInProgress: boolean;
  onResume: () => void;
  onLearner: (age: number) => void;
  onParent: () => void;
  onDemoFresh: () => void;
  onDemoShowcase: () => void;
}) {
  const [mode, setMode] = useState<"choices" | "age" | "demo">("choices");
  const [ageInput, setAgeInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardianAge, setGuardianAge] = useState<number | null>(null);

  function submitAge() {
    const age = parseAge(ageInput);
    if (age === null || !isValidLearnerAge(age)) {
      setError("Nova is for learners aged 12 to 18. Please enter an age in that range.");
      setGuardianAge(null);
      return;
    }
    setError(null);
    if (requiresGuardian(age)) {
      // Show the friendly guardian requirement before routing.
      setGuardianAge(age);
      return;
    }
    onLearner(age);
  }

  if (mode === "age") {
    return (
      <section className="grid items-center gap-8 lg:grid-cols-[0.82fr_1.18fr]">
        <div className="mx-auto w-full max-w-md">
          <Badge tone="cyan" icon="👋">
            I&apos;m a learner
          </Badge>
          <h1 className="mt-5 text-h1 text-ink">How old are you?</h1>
          <p className="mt-2 text-ink-muted">
            Your age helps Nova set how things look and read — it never decides
            how clever you are or how hard your projects get.
          </p>

          <div className="mt-6">
            <TextField
              label="My age"
              type="number"
              inputMode="numeric"
              min={12}
              max={18}
              value={ageInput}
              onChange={(e) => {
                setAgeInput(e.target.value);
                setGuardianAge(null);
                setError(null);
              }}
              error={error ?? undefined}
              hint="Nova is for ages 12–18."
              autoFocus
            />
          </div>

          {guardianAge !== null ? (
            <Card tone="purple" className="mt-5">
              <p className="font-display text-lg text-ink">
                {GUARDIAN_REQUIRED_MESSAGE}
              </p>
              <p className="mt-2 text-sm text-ink-muted">
                For ages 12–17, a grown-up sets up Nova with you. At 18 you can set
                up on your own.
              </p>
              <div className="mt-4">
                <Button block onClick={() => onLearner(guardianAge)} trailingIcon="→">
                  Continue to parent or guardian setup
                </Button>
              </div>
            </Card>
          ) : (
            <div className="mt-6 flex items-center justify-between">
              <Button variant="secondary" leadingIcon="←" onClick={() => setMode("choices")}>
                Back
              </Button>
              <Button onClick={submitAge} trailingIcon="→">
                Continue
              </Button>
            </div>
          )}
        </div>
        <div>
          <WorldExperience variant="hero" />
        </div>
      </section>
    );
  }

  return (
    <section className="nova-animate-fade-in">
      <div className="grid items-center gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12">
        <div>
          <Badge tone="cyan" icon="✦">
            AI &amp; tech learning for ages 12–18
          </Badge>
          <h1 className="nova-editorial-heading mt-6 text-display text-ink">
            Build your own AI.{" "}
            <span className="bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent">
              Learn how it thinks.
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-ink-muted">
            Create creatures, games, stories, and smart tools with a 3D crew
            that reacts to your progress. Your ideas come first; Nova helps you
            test and improve them.
          </p>
          <div className="mt-5 flex flex-wrap gap-2" aria-label="How Nova works">
            {["① Imagine", "② Build", "③ Test", "④ Explain"].map((step) => (
              <span
                key={step}
                className="rounded-pill border border-border bg-surface/70 px-3 py-1.5 text-sm font-bold text-ink"
              >
                {step}
              </span>
            ))}
          </div>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Button size="lg" onClick={() => setMode("age")} trailingIcon="→">
              I&apos;m a learner
            </Button>
            <Button size="lg" variant="secondary" onClick={onParent} leadingIcon="🛡️">
              Parent or guardian
            </Button>
            <Button size="lg" variant="ghost" onClick={() => setMode("demo")}>
              Explore a demo
            </Button>
          </div>
        </div>
        <div>
          <WorldExperience variant="hero" />
        </div>
      </div>

      {setupInProgress ? (
        <div className="mx-auto mt-6 max-w-xl">
          <Card tone="cyan" className="flex items-center justify-between gap-4">
            <span className="text-ink">You have a setup in progress.</span>
            <Button size="sm" onClick={onResume} trailingIcon="→">
              Resume setup
            </Button>
          </Card>
        </div>
      ) : null}

      {mode === "demo" ? (
        <div className="mx-auto mt-8 max-w-3xl">
          <Card tone="purple">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-h3 text-ink">Explore a demo</h2>
              <Badge tone="neutral">Fictional data</Badge>
            </div>
            <p className="mt-2 text-ink-muted">
              Everything in the demo is fictional. It replaces the current local
              data. Pick a starting point:
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={onDemoFresh}
                className="rounded-card bg-surface/80 p-5 text-left ring-1 ring-border outline-none hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span className="font-display text-h3 text-ink">🚀 Start a fresh mission</span>
                <span className="mt-1 block text-sm text-ink-muted">A fictional learner with a recommended mission to play.</span>
              </button>
              <button
                type="button"
                onClick={onDemoShowcase}
                className="rounded-card bg-surface/80 p-5 text-left ring-1 ring-border outline-none hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span className="font-display text-h3 text-ink">🏆 View a completed showcase</span>
                <span className="mt-1 block text-sm text-ink-muted">Completed Frostclaw + Prompt Quest, evidence, streak, and Parent Mode data.</span>
              </button>
            </div>
          </Card>
        </div>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ */

function ProfileSwitcher({
  learners,
  onSelect,
  onAddLearner,
  onParentMode,
}: {
  learners: LearnerProfile[];
  onSelect: (id: string) => void;
  onAddLearner: () => void;
  onParentMode: () => void;
}) {
  return (
    <section className="nova-animate-fade-in">
      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
            Who&apos;s learning?
          </p>
          <h1 className="mt-1 text-h1 text-ink">Choose a profile</h1>
        </div>
        <Button variant="secondary" onClick={onParentMode} leadingIcon="🛡️">
          Parent Mode
        </Button>
      </header>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {learners.map((l) => {
          const band = bandForAge(l.age);
          return (
            <li key={l.id}>
              <button
                type="button"
                onClick={() => onSelect(l.id)}
                className="flex w-full min-h-touch items-center gap-4 rounded-card bg-surface/80 p-5 text-left ring-1 ring-border shadow-card outline-none transition-[transform,box-shadow] duration-[var(--duration-base)] hover:-translate-y-1 hover:shadow-glow-cyan focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                <span
                  aria-hidden="true"
                  className="grid h-14 w-14 shrink-0 place-items-center rounded-pill bg-gradient-to-br from-cyan-400/30 to-purple-500/30 text-3xl ring-1 ring-border"
                >
                  {AVATAR_EMOJI[l.avatarId as AvatarId] ?? "✨"}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-display text-h3 text-ink">
                    {l.displayName}
                  </span>
                  <span className="mt-1 flex items-center gap-2 text-sm text-ink-muted">
                    <Badge tone="cyan">{BAND_LABELS[band]}</Badge>
                  </span>
                </span>
              </button>
            </li>
          );
        })}

        <li>
          <button
            type="button"
            onClick={onAddLearner}
            className="flex h-full w-full min-h-touch items-center justify-center gap-2 rounded-card border-2 border-dashed border-border p-5 font-display font-semibold text-ink-muted outline-none transition-colors hover:border-cyan-400/60 hover:text-ink focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <span aria-hidden="true" className="text-2xl">
              ＋
            </span>
            Add another learner
          </button>
        </li>
      </ul>
    </section>
  );
}
