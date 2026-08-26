"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PageContainer } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Modal } from "@/components/ui/Modal";
import { TextField } from "@/components/ui/TextField";
import { SelectField } from "@/components/ui/SelectField";
import { OptionChip, ErrorSummary } from "@/components/setup/controls";
import { useAppState } from "@/lib/data/AppStateProvider";
import { bandForAge } from "@/lib/data/bands";
import { LearnerFeedbackPanel } from "@/components/pilot/LearnerFeedbackPanel";
import type { LearnerProfile, MissionSession } from "@/lib/data/types";
import {
  BODY_FORMS,
  COLOR_PALETTES,
  ENERGY_SOURCES,
  HABITATS,
  LABELS,
  LIMITS,
  MISSION_ID,
  PERSONALITIES,
  SCENARIO_LABELS,
  SPECIAL_SENSES,
  STAGE_TITLES,
  STAGES,
  SURVIVAL_FEATURES,
  FIT_LABELS,
  type FrostclawStage,
} from "@/lib/mission/frostclaw/constants";
import type {
  BattleJudgment,
  Creature,
  FrostclawState,
  Reflection,
} from "@/lib/mission/frostclaw/types";
import {
  createFrostclawSession,
  ensureNova,
  commit as commitIdea,
  openHint,
  recordBattle,
  recordImprovements,
  recordReflection,
  recordTest,
  validateBattle,
  validateImagine,
  validateImprove,
  validateReflection,
  prevStage,
  stageIndex,
} from "@/lib/mission/frostclaw/session";
import { computeImprovements } from "@/lib/mission/frostclaw/improvements";
import { runSimulation } from "@/lib/mission/frostclaw/simulator";
import { buildArtifact, buildThinkingTrail } from "@/lib/mission/frostclaw/artifact";
import { FrostclawPreview } from "./FrostclawPreview";

export function FrostclawMission() {
  const app = useAppState();

  if (!app.hydrated) {
    return (
      <PageContainer>
        <div role="status" className="py-24 text-center text-ink-muted">
          <span aria-hidden="true" className="nova-animate-float block text-5xl">❄️</span>
          <span className="mt-4 block font-display text-lg">Loading mission…</span>
        </div>
      </PageContainer>
    );
  }

  const learner =
    app.state.learners.find((l) => l.id === app.state.activeLearnerId) ?? null;
  if (!learner) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <span aria-hidden="true" className="text-5xl">🧑‍🚀</span>
          <h1 className="mt-4 text-h1 text-ink">Choose a learner first</h1>
          <p className="mt-3 text-ink-muted">Missions belong to a learner profile.</p>
          <div className="mt-8">
            <ButtonLink href="/" leadingIcon="🏠">Choose a profile</ButtonLink>
          </div>
        </Card>
      </PageContainer>
    );
  }

  // Only ever consider THIS learner's sessions (no cross-profile leakage).
  const mine = app.state.sessions.filter(
    (s) => s.learnerId === learner.id && s.missionId === MISSION_ID,
  );
  const active = mine.find((s) => s.status === "in-progress" && s.frostclaw);
  const completed = mine
    .filter((s) => s.status === "completed")
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));

  if (active) {
    return <ActiveMission key={active.id} learner={learner} session={active} />;
  }

  // A just-finished / previously-completed session shows the celebration
  // (its stage is "complete"); it offers "Start again" to run a fresh session.
  const latestCompleted = completed[0];
  if (latestCompleted?.frostclaw) {
    return (
      <ActiveMission key={latestCompleted.id} learner={learner} session={latestCompleted} />
    );
  }

  // No session at all: first-time start screen.
  const support =
    learner.selectedSupportLevels["creative-building"] ?? learner.defaultSupportLevel;
  const start = () => {
    const session = createFrostclawSession(learner, support);
    app.startMission(session);
  };
  const lastArtifactId = completed[0]
    ? app.state.artifacts.find((a) => a.sessionId === completed[0].id)?.id
    : undefined;

  return (
    <PageContainer width="narrow">
      <Card tone="cyan" className="text-center">
        <span aria-hidden="true" className="text-6xl">❄️</span>
        <h1 className="mt-4 text-h1 text-ink">Frostclaw Creature Lab</h1>
        <p className="mt-3 text-ink-muted">
          Design a creature that can survive on the frozen planet Glacia. You
          make the first idea — Nova offers an alternative later.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button size="lg" onClick={start} leadingIcon="🚀">
            {completed.length > 0 ? "Try again" : "Start mission"}
          </Button>
          {lastArtifactId ? (
            <ButtonLink href={`/creations/${lastArtifactId}`} variant="secondary" size="lg">
              View my creation
            </ButtonLink>
          ) : null}
          <ButtonLink href="/home" variant="ghost" size="lg">Back to home</ButtonLink>
        </div>
      </Card>
    </PageContainer>
  );
}

/* ------------------------------------------------------------------ */

function ActiveMission({
  learner,
  session,
}: {
  learner: LearnerProfile;
  session: MissionSession;
}) {
  const app = useAppState();
  const router = useRouter();
  const [errors, setErrors] = useState<string[]>([]);
  const [confirmStartOver, setConfirmStartOver] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const finishingRef = useRef(false);

  const rawFc = session.frostclaw;
  const band = bandForAge(learner.age);
  const reduced =
    learner.accessibility.reducedReadingDensity || learner.preferences.readingSupport;

  // Corrupted / missing mission data -> safe recovery.
  if (!rawFc) {
    return (
      <PageContainer width="narrow">
        <Card tone="purple" className="text-center">
          <h1 className="text-h2 text-ink">This mission needs a restart</h1>
          <p className="mt-3 text-ink-muted">The saved progress couldn&apos;t be read.</p>
          <div className="mt-6">
            <Button
              onClick={() => {
                const fresh = createFrostclawSession(learner, learner.defaultSupportLevel);
                app.updateMissionSession(session.id, { frostclaw: fresh.frostclaw, status: "in-progress" });
              }}
            >
              Start over
            </Button>
          </div>
        </Card>
      </PageContainer>
    );
  }

  const fc: FrostclawState = rawFc;
  const stage = fc.stage;
  const patch = (p: Partial<FrostclawState>) =>
    app.updateMissionSession(session.id, { frostclaw: { ...fc, ...p } });
  const setCreature = (c: Partial<Creature>) =>
    patch({ currentCreature: { ...fc.currentCreature, ...c } });

  const showErrors = (errs: string[]) => {
    setErrors(errs);
    if (errs.length) requestAnimationFrame(() => errorRef.current?.focus());
  };

  function goStage(target: FrostclawStage) {
    setErrors([]);
    patch({ stage: target });
  }

  function onContinue() {
    setErrors([]);
    switch (stage) {
      case "welcome":
        return goStage("imagine");
      case "imagine": {
        const errs = validateImagine(fc);
        if (errs.length) return showErrors(errs);
        // Commit, record original-idea evidence once, then Build.
        const { frostclaw, evidence } = commitIdea(fc, learner.id);
        evidence.forEach(app.recordEvidence);
        app.updateMissionSession(session.id, {
          frostclaw: { ...frostclaw, stage: "build" },
        });
        return;
      }
      case "build":
        return patch({ ...ensureNova(fc), stage: "battle" });
      case "battle": {
        const errs = validateBattle(fc.battle);
        if (errs.length) return showErrors(errs);
        const { frostclaw, evidence } = recordBattle(fc, fc.battle!, learner.id);
        evidence.forEach(app.recordEvidence);
        app.updateMissionSession(session.id, { frostclaw: { ...frostclaw, stage: "improve" } });
        return;
      }
      case "improve": {
        const reason = fc.improvements?.reasonForMainChange ?? "";
        const imp = computeImprovements(fc.committedIdea!, fc.currentCreature, reason, fc.novaAlternative);
        const errs = validateImprove(imp);
        if (errs.length) return showErrors(errs);
        const { frostclaw, evidence } = recordImprovements(fc, imp, learner.id);
        evidence.forEach(app.recordEvidence);
        app.updateMissionSession(session.id, { frostclaw: { ...frostclaw, stage: "test" } });
        return;
      }
      case "test": {
        if (!fc.testResults) return showErrors(["Run the environment tests to continue."]);
        return goStage("create");
      }
      case "create":
        return goStage("reflect");
      case "reflect": {
        const errs = validateReflection(fc.finalExplanation ?? "", fc.reflection, reduced);
        if (errs.length) return showErrors(errs);
        return finish();
      }
    }
  }

  function finish() {
    if (finishingRef.current) return; // block duplicate completion clicks
    finishingRef.current = true;

    const reflection = fc.reflection ?? {
      proudOf: "",
      changedFromFirst: "",
      novaMissed: "",
      testingTaught: "",
      improveAgain: "",
    };
    // Record reflection/completion evidence (final-project-explained,
    // task-completed, and step-completed-without-hint when supported).
    const { frostclaw, evidence } = recordReflection(
      fc,
      reflection,
      fc.finalExplanation ?? "",
      fc.finalTitle ?? fc.currentCreature.name,
      learner.id,
    );
    evidence.forEach(app.recordEvidence);

    const trail = buildThinkingTrail(frostclaw);
    const artifact = buildArtifact(frostclaw, learner.id, session.id, trail.id);
    app.saveArtifact(artifact); // dedup by id/session
    app.updateMissionSession(session.id, {
      frostclaw: { ...frostclaw, stage: "complete", artifactId: artifact.id },
      thinkingTrail: trail,
      status: "completed",
    });
    app.completeMission(session.id, "create-mission"); // dedup by session
  }

  function onBack() {
    setErrors([]);
    if (stage === "welcome") return router.push("/home");
    patch({ stage: prevStage(stage) });
  }

  function doStartOver() {
    const fresh = createFrostclawSession(learner, fc.supportLevel);
    app.updateMissionSession(session.id, { frostclaw: fresh.frostclaw, status: "in-progress" });
    setConfirmStartOver(false);
  }

  const total = STAGES.length;
  const stepNum = stageIndex(stage) + 1;

  return (
    <PageContainer>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-2xl">❄️</span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
              Frostclaw · {STAGE_TITLES[stage]}
            </p>
            <p className="text-sm text-ink-faint">
              Stage {stepNum} of {total}
            </p>
          </div>
        </div>
        <div className="flex gap-1">
          <ButtonLink href="/home" variant="ghost" size="sm">Exit</ButtonLink>
          {stage !== "complete" ? (
            <Button variant="ghost" size="sm" onClick={() => setConfirmStartOver(true)}>
              Start over
            </Button>
          ) : null}
        </div>
      </header>

      <div className="mb-6">
        <ProgressBar value={stepNum} max={total} tone="cyan" label={STAGE_TITLES[stage]} />
      </div>

      <main id="main-content" tabIndex={-1} className="outline-none">
        {stage === "welcome" && <Welcome band={band} />}
        {stage === "imagine" && (
          <Imagine fc={fc} band={band} setCreature={setCreature} setExplanation={(t) => patch({ currentExplanation: t })} />
        )}
        {stage === "build" && (
          <Build fc={fc} band={band} setCreature={setCreature} onHint={(lvl) => {
            const { frostclaw, evidence } = openHint(fc, "build", lvl, learner.id);
            evidence.forEach(app.recordEvidence);
            if (evidence.length) app.updateMissionSession(session.id, { frostclaw });
          }} />
        )}
        {stage === "battle" && (
          <BattleStage fc={fc} setBattle={(b) => patch({ battle: b })} />
        )}
        {stage === "improve" && (
          <Improve fc={fc} setCreature={setCreature} setReason={(r) =>
            patch({ improvements: computeImprovements(fc.committedIdea!, fc.currentCreature, r, fc.novaAlternative) })
          } />
        )}
        {stage === "test" && (
          <TestStage fc={fc} onRun={() => {
            const results = runSimulation(fc.currentCreature);
            const { frostclaw, evidence } = recordTest(fc, results, learner.id);
            evidence.forEach(app.recordEvidence);
            app.updateMissionSession(session.id, { frostclaw });
          }} />
        )}
        {stage === "create" && <CreateStage fc={fc} setTitle={(t) => patch({ finalTitle: t })} />}
        {stage === "reflect" && (
          <Reflect fc={fc} reduced={reduced} setReflection={(r) => patch({ reflection: r })} setFinal={(t) => patch({ finalExplanation: t })} />
        )}
        {stage === "complete" && (
          <Complete learner={learner} session={session} band={band} />
        )}
      </main>

      {errors.length > 0 ? (
        <div className="mt-6">
          <ErrorSummary ref={errorRef} errors={errors} />
        </div>
      ) : null}

      {stage !== "complete" ? (
        <footer className="mt-8 flex items-center justify-between gap-3">
          <Button variant="secondary" onClick={onBack} leadingIcon="←">
            {stage === "welcome" ? "Exit" : "Back"}
          </Button>
          <Button onClick={onContinue} trailingIcon="→">
            {stage === "reflect" ? "Finish & save" : "Continue"}
          </Button>
        </footer>
      ) : null}

      <Modal
        open={confirmStartOver}
        onClose={() => setConfirmStartOver(false)}
        title="Start this mission over?"
        description="This clears your current Frostclaw progress. Finished creations you already saved are kept."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmStartOver(false)}>Keep going</Button>
            <Button variant="danger" onClick={doStartOver}>Yes, start over</Button>
          </>
        }
      />
    </PageContainer>
  );
}

/* --------------------------- Stage views --------------------------- */

function Welcome({ band }: { band: string }) {
  const bullets = [
    "Planet Glacia is severely cold.",
    "Whiteout winds can appear without warning.",
    "Food is scarce.",
    "The frozen ground makes moving hard.",
  ];
  return (
    <Card tone="cyan">
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <Badge tone="cyan" icon="🪐">Planet Glacia</Badge>
          <h1 className="mt-4 text-h1 text-ink">Design a creature that survives here</h1>
          <ul className="mt-4 flex flex-col gap-2 text-ink-muted">
            {bullets.map((b) => (
              <li key={b} className="flex items-start gap-2">
                <span aria-hidden="true" className="mt-0.5 text-cyan-300">◆</span>
                {b}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-ink-muted">
            {band === "maker-lab"
              ? "Brief: produce an original creature concept meeting the environmental constraints. Nova will offer one alternative to critique."
              : "There's no single correct creature. You create the first idea. Nova offers an alternative later — and Nova's design isn't automatically better."}
          </p>
        </div>
        <div className="grid place-items-center rounded-card bg-space-900/50 p-6 text-7xl" aria-hidden="true">
          ❄️🐾
        </div>
      </div>
    </Card>
  );
}

function EnumSelect<T extends string>({
  label,
  value,
  options,
  labels,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly T[];
  labels: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <SelectField
      label={label}
      value={value}
      options={options.map((o) => ({ value: o, label: labels[o] }))}
      onChange={(e) => onChange(e.target.value as T)}
    />
  );
}

function Imagine({
  fc,
  band,
  setCreature,
  setExplanation,
}: {
  fc: FrostclawState;
  band: string;
  setCreature: (c: Partial<Creature>) => void;
  setExplanation: (t: string) => void;
}) {
  const c = fc.currentCreature;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <p className="text-ink-muted">
          {band === "discovery"
            ? "Make your own creature first. Pick what feels right — there are no wrong answers."
            : "Design your original concept before Nova appears. Your idea comes first."}
        </p>
        <TextField
          label="Creature name"
          value={c.name}
          maxLength={LIMITS.name}
          onChange={(e) => setCreature({ name: e.target.value })}
          placeholder="e.g. Snowmane"
          required
        />
        <fieldset>
          <legend className="mb-2 font-display font-semibold text-ink">Body form</legend>
          <div className="flex flex-wrap gap-2">
            {BODY_FORMS.map((b) => (
              <OptionChip key={b} selected={c.bodyForm === b} onToggle={() => setCreature({ bodyForm: b })}>
                {LABELS.bodyForm[b]}
              </OptionChip>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <EnumSelect label="Habitat" value={c.habitat} options={HABITATS} labels={LABELS.habitat} onChange={(v) => setCreature({ habitat: v })} />
          <EnumSelect label="Energy source" value={c.energySource} options={ENERGY_SOURCES} labels={LABELS.energySource} onChange={(v) => setCreature({ energySource: v })} />
          <EnumSelect label="Main survival feature" value={c.mainFeature} options={SURVIVAL_FEATURES} labels={LABELS.feature} onChange={(v) => setCreature({ mainFeature: v })} />
          <EnumSelect label="Secondary survival feature" value={c.secondaryFeature} options={SURVIVAL_FEATURES} labels={LABELS.feature} onChange={(v) => setCreature({ secondaryFeature: v })} />
          <EnumSelect label="Special sense" value={c.specialSense} options={SPECIAL_SENSES} labels={LABELS.sense} onChange={(v) => setCreature({ specialSense: v })} />
          <EnumSelect label="Personality" value={c.personality} options={PERSONALITIES} labels={LABELS.personality} onChange={(v) => setCreature({ personality: v })} />
        </div>
        <TextField
          label="Invent your own feature (optional)"
          value={c.customFeature ?? ""}
          maxLength={LIMITS.customFeature}
          onChange={(e) => setCreature({ customFeature: e.target.value })}
          placeholder="e.g. glowing frost antennae"
        />
        <label className="flex flex-col gap-1.5">
          <span className="font-display font-semibold text-ink">
            How does YOUR creature survive? <span className="text-cyan-300">*</span>
          </span>
          <textarea
            value={fc.currentExplanation}
            maxLength={LIMITS.explanation}
            onChange={(e) => setExplanation(e.target.value)}
            rows={4}
            placeholder="Explain your own idea in your words. Nova hasn't helped yet — this is all you."
            className="w-full rounded-field bg-space-900/70 p-4 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          />
        </label>
      </div>
      <div className="lg:sticky lg:top-6 lg:self-start">
        <Card>
          <FrostclawPreview creature={c} />
        </Card>
      </div>
    </div>
  );
}

function HintBox({
  support,
  history,
  onOpen,
}: {
  support: string;
  history: FrostclawState["hintHistory"];
  onOpen: (level: 1 | 2 | 3) => void;
}) {
  // Challenge mode: no automatic hints shown.
  if (support === "challenge") return null;
  const HINTS: Record<1 | 2 | 3, string> = {
    1: "Guiding question: what is the single biggest danger on Glacia for your creature?",
    2: "Constraint: whiteout winds and deep-freeze nights are the harshest tests to plan for.",
    3: "Small example: thick fur helps in wind, but a wind-sail fin can get caught. What fits YOUR idea?",
  };
  const opened = (lvl: 1 | 2 | 3) => history.some((h) => h.stage === "build" && h.level === lvl);
  return (
    <Card tone="purple">
      <h3 className="text-h3 text-ink">Need a nudge?</h3>
      <p className="mt-1 text-sm text-ink-muted">Hints never finish the design for you.</p>
      <div className="mt-3 flex flex-col gap-2">
        {([1, 2, 3] as const).map((lvl) => (
          <div key={lvl}>
            {opened(lvl) ? (
              <p className="rounded-field bg-space-900/60 p-3 text-sm text-ink">{HINTS[lvl]}</p>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => onOpen(lvl)}>
                Show hint {lvl}
              </Button>
            )}
          </div>
        ))}
      </div>
    </Card>
  );
}

function Build({
  fc,
  band,
  setCreature,
  onHint,
}: {
  fc: FrostclawState;
  band: string;
  setCreature: (c: Partial<Creature>) => void;
  onHint: (level: 1 | 2 | 3) => void;
}) {
  const c = fc.currentCreature;
  const isMaker = band === "maker-lab";
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="lg:order-2">
        <Card>
          <FrostclawPreview creature={c} className={band === "discovery" ? "max-w-md mx-auto" : ""} />
        </Card>
        <div className="mt-4">
          <HintBox support={fc.supportLevel} history={fc.hintHistory} onOpen={onHint} />
        </div>
      </div>
      <div className="flex flex-col gap-4 lg:order-1">
        <p className="text-ink-muted">
          {isMaker
            ? "Refine your build. Requirements: survive wind, cold, scarce food, and hard terrain."
            : "Shape your creature. Watch the preview update as you choose."}
        </p>
        <fieldset>
          <legend className="mb-2 font-display font-semibold text-ink">Color palette</legend>
          <div className="flex flex-wrap gap-2">
            {COLOR_PALETTES.map((p) => (
              <OptionChip key={p} selected={c.colorPalette === p} onToggle={() => setCreature({ colorPalette: p })}>
                {LABELS.palette[p]}
              </OptionChip>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <EnumSelect label="Main feature" value={c.mainFeature} options={SURVIVAL_FEATURES} labels={LABELS.feature} onChange={(v) => setCreature({ mainFeature: v })} />
          <EnumSelect label="Secondary feature" value={c.secondaryFeature} options={SURVIVAL_FEATURES} labels={LABELS.feature} onChange={(v) => setCreature({ secondaryFeature: v })} />
        </div>
        <TextField
          label="Invent your own feature (optional)"
          value={c.customFeature ?? ""}
          maxLength={LIMITS.customFeature}
          onChange={(e) => setCreature({ customFeature: e.target.value })}
        />
        {isMaker ? (
          <Card tone="default">
            <h3 className="font-display font-semibold text-ink">Design brief</h3>
            <ul className="mt-2 list-disc pl-5 text-sm text-ink-muted">
              <li>Constraint: survive whiteout wind and deep-freeze night.</li>
              <li>Resource trade-off: energy source vs. warmth features.</li>
              <li>Success criteria: at least one strong fit, no fatal vulnerability.</li>
            </ul>
          </Card>
        ) : null}
      </div>
    </div>
  );
}

function ThreeViews({ fc }: { fc: FrostclawState }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      <Card tone="cyan">
        <Badge tone="cyan">My first idea</Badge>
        {fc.committedIdea ? <FrostclawPreview creature={fc.committedIdea.creature} /> : null}
      </Card>
      <Card tone="default">
        <Badge tone="neutral">My current design</Badge>
        <FrostclawPreview creature={fc.currentCreature} />
      </Card>
      <Card tone="purple">
        <Badge tone="purple">Nova&apos;s alternative</Badge>
        {fc.novaAlternative ? <FrostclawPreview creature={fc.novaAlternative.creature} /> : null}
      </Card>
    </div>
  );
}

function BattleStage({
  fc,
  setBattle,
}: {
  fc: FrostclawState;
  setBattle: (b: BattleJudgment) => void;
}) {
  const nova = fc.novaAlternative;
  const b: BattleJudgment = fc.battle ?? {
    didWell: "",
    mightFail: "",
    misunderstood: "",
    keepFromMine: "",
    why: "",
  };
  const set = (patch: Partial<BattleJudgment>) => setBattle({ ...b, ...patch });
  const field = (
    label: string,
    key: keyof BattleJudgment,
    ph: string,
    required = false,
  ) => (
    <label className="flex flex-col gap-1.5">
      <span className="font-display font-semibold text-ink">
        {label} {required ? <span className="text-cyan-300">*</span> : null}
      </span>
      <textarea
        value={b[key]}
        maxLength={LIMITS.judgmentField}
        onChange={(e) => set({ [key]: e.target.value } as Partial<BattleJudgment>)}
        rows={2}
        placeholder={ph}
        className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      />
    </label>
  );
  return (
    <div className="flex flex-col gap-6">
      <ThreeViews fc={fc} />
      {nova ? (
        <Card tone="purple">
          <p className="text-ink">{nova.summary}</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-cyan-300">Nova&apos;s strengths</p>
              <ul className="mt-1 list-disc pl-5 text-sm text-ink-muted">
                {nova.strengths.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </div>
            <div>
              <p className="text-sm font-semibold text-warning">Possible weak spots</p>
              <ul className="mt-1 list-disc pl-5 text-sm text-ink-muted">
                {nova.vulnerabilities.map((v) => <li key={v}>{v}</li>)}
              </ul>
            </div>
          </div>
        </Card>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("What did Nova do well?", "didWell", "One strength you noticed.", true)}
        {field("What might fail?", "mightFail", "One risk or weak spot.", true)}
        {field("What did Nova misunderstand? (optional)", "misunderstood", "Anything Nova got wrong about Glacia.")}
        {field("Which part of YOUR design will you keep?", "keepFromMine", "Your decision.", true)}
      </div>
      {field("Why? (your judgment)", "why", "Explain your reasoning.", true)}
    </div>
  );
}

function Improve({
  fc,
  setCreature,
  setReason,
}: {
  fc: FrostclawState;
  setCreature: (c: Partial<Creature>) => void;
  setReason: (r: string) => void;
}) {
  const c = fc.currentCreature;
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="lg:order-2">
        <ThreeViews fc={fc} />
      </div>
      <div className="flex flex-col gap-4 lg:order-1">
        <p className="text-ink-muted">
          Improve your design if you want to. Changing your mind is fine — so is
          keeping your idea, as long as you can say why. Improving is not the
          same as copying Nova.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <EnumSelect label="Energy source" value={c.energySource} options={ENERGY_SOURCES} labels={LABELS.energySource} onChange={(v) => setCreature({ energySource: v })} />
          <EnumSelect label="Main feature" value={c.mainFeature} options={SURVIVAL_FEATURES} labels={LABELS.feature} onChange={(v) => setCreature({ mainFeature: v })} />
          <EnumSelect label="Secondary feature" value={c.secondaryFeature} options={SURVIVAL_FEATURES} labels={LABELS.feature} onChange={(v) => setCreature({ secondaryFeature: v })} />
          <EnumSelect label="Body form" value={c.bodyForm} options={BODY_FORMS} labels={LABELS.bodyForm} onChange={(v) => setCreature({ bodyForm: v })} />
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="font-display font-semibold text-ink">
            Explain your most important change — or why you kept your design{" "}
            <span className="text-cyan-300">*</span>
          </span>
          <textarea
            value={fc.improvements?.reasonForMainChange ?? ""}
            maxLength={LIMITS.explanation}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          />
        </label>
      </div>
    </div>
  );
}

function TestStage({ fc, onRun }: { fc: FrostclawState; onRun: () => void }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-ink-muted">
        Test your creature against Planet Glacia. There&apos;s no single winner —
        each result shows what fits and what to think about.
      </p>
      {!fc.testResults ? (
        <div>
          <Button onClick={onRun} leadingIcon="🧪">Run environment tests</Button>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {fc.testResults.map((r) => (
            <Card as="li" key={r.scenario} tone={r.fit === "strong-fit" ? "cyan" : "default"}>
              <div className="flex items-center justify-between">
                <h3 className="text-h3 text-ink">{SCENARIO_LABELS[r.scenario]}</h3>
                <Badge tone={r.fit === "strong-fit" ? "success" : r.fit === "needs-attention" ? "warning" : "purple"}>
                  {FIT_LABELS[r.fit]}
                </Badge>
              </div>
              {r.helpfulFeatures.length > 0 ? (
                <p className="mt-2 text-sm text-ink-muted"><span className="text-success">Helps:</span> {r.helpfulFeatures.join(", ")}</p>
              ) : null}
              {r.vulnerabilities.length > 0 ? (
                <p className="mt-1 text-sm text-ink-muted"><span className="text-warning">Watch:</span> {r.vulnerabilities.join(", ")}</p>
              ) : null}
              <p className="mt-1 text-sm text-ink-faint">{r.questions[0]}</p>
            </Card>
          ))}
        </ul>
      )}
      {fc.testResults ? (
        <p className="text-sm text-ink-muted">
          You can go Back to Improve once more, or Continue to build your Frostclaw.
        </p>
      ) : null}
    </div>
  );
}

function CreateStage({ fc, setTitle }: { fc: FrostclawState; setTitle: (t: string) => void }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <FrostclawPreview creature={fc.currentCreature} className="max-w-md mx-auto" />
      </Card>
      <div className="flex flex-col gap-4">
        <p className="text-ink-muted">This is your finished Frostclaw. Give it a title to save.</p>
        <TextField
          label="Creation title"
          value={fc.finalTitle ?? fc.currentCreature.name}
          maxLength={LIMITS.name}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Card tone="cyan">
          <p className="text-sm text-ink-muted">
            Nova&apos;s alternative and your judgment are saved alongside your design,
            so your Thinking Trail stays with the creation.
          </p>
        </Card>
      </div>
    </div>
  );
}

function Reflect({
  fc,
  reduced,
  setReflection,
  setFinal,
}: {
  fc: FrostclawState;
  reduced: boolean;
  setReflection: (r: Reflection) => void;
  setFinal: (t: string) => void;
}) {
  const r: Reflection = fc.reflection ?? {
    proudOf: "",
    changedFromFirst: "",
    novaMissed: "",
    testingTaught: "",
    improveAgain: "",
  };
  const set = (patch: Partial<Reflection>) => setReflection({ ...r, ...patch });
  const q = (label: string, key: keyof Reflection) => (
    <label className="flex flex-col gap-1.5">
      <span className="font-display font-semibold text-ink">{label}</span>
      <textarea
        value={r[key]}
        maxLength={LIMITS.reflectionField}
        onChange={(e) => set({ [key]: e.target.value } as Partial<Reflection>)}
        rows={reduced ? 1 : 2}
        className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      />
    </label>
  );
  return (
    <div className="flex flex-col gap-4">
      <p className="text-ink-muted">
        {reduced ? "A short answer is perfectly fine." : "Take a moment to reflect on your creature."}
      </p>
      {!reduced ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {q("What are you most proud of?", "proudOf")}
          {q("What changed from your first idea?", "changedFromFirst")}
          {q("What did Nova get wrong or miss?", "novaMissed")}
          {q("What did testing teach you?", "testingTaught")}
        </div>
      ) : (
        <div className="grid gap-4">{q("What are you most proud of?", "proudOf")}</div>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="font-display font-semibold text-ink">
          Final explanation of your creature <span className="text-cyan-300">*</span>
        </span>
        <textarea
          value={fc.finalExplanation ?? ""}
          maxLength={LIMITS.explanation}
          onChange={(e) => setFinal(e.target.value)}
          rows={reduced ? 2 : 4}
          placeholder={reduced ? "A sentence or two is great." : "Explain your final design and decisions."}
          className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        />
      </label>
    </div>
  );
}

function Complete({
  learner,
  session,
  band,
}: {
  learner: LearnerProfile;
  session: MissionSession;
  band: string;
}) {
  const app = useAppState();
  const fc = session.frostclaw!;
  const powers = app.getThinkingPowers(learner.id).filter((p) => p.observationCount > 0);
  const streak = app.getStreak(learner.id);
  const artifactId = fc.artifactId;
  const celebrate =
    band === "discovery" &&
    !learner.accessibility.reducedMotion; // reduced-motion disables the animation

  return (
    <div className="flex flex-col gap-6">
      <Card tone="cyan" className="text-center">
        <span aria-hidden="true" className={"text-6xl " + (celebrate ? "nova-animate-float inline-block" : "")}>
          🎉❄️
        </span>
        <h1 className="mt-3 text-h1 text-ink">Nice work, {learner.displayName}!</h1>
        <p className="mt-2 text-ink-muted">You designed and defended your own Frostclaw.</p>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <FrostclawPreview creature={fc.currentCreature} className="max-w-xs mx-auto" />
          <p className="mt-2 text-center font-display text-h3 text-ink">
            {fc.finalTitle || fc.currentCreature.name}
          </p>
        </Card>
        <Card>
          <h2 className="text-h3 text-ink">Your final explanation</h2>
          <p className="mt-2 text-ink-muted">{fc.finalExplanation}</p>
          <div className="mt-4">
            <p className="text-sm font-semibold text-cyan-300">Thinking Powers practised</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {powers.length > 0 ? powers.map((p) => (
                <Badge key={p.id} tone="cyan">{p.label}</Badge>
              )) : <span className="text-sm text-ink-muted">Recorded from this mission.</span>}
            </div>
            <p className="mt-3 text-sm text-ink-muted">🔥 Streak: {streak} {streak === 1 ? "day" : "days"}</p>
          </div>
        </Card>
      </div>

      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        {artifactId ? (
          <ButtonLink href={`/creations/${artifactId}`} leadingIcon="🎨">View creation</ButtonLink>
        ) : null}
        <Button
          variant="secondary"
          onClick={() =>
            app.startMission(createFrostclawSession(learner, fc.supportLevel))
          }
        >
          Start again
        </Button>
        <ButtonLink href="/home" variant="ghost">Return home</ButtonLink>
        <ButtonLink href="/missions" variant="ghost">Try another mission</ButtonLink>
      </div>

      {artifactId ? (
        <LearnerFeedbackPanel
          learnerId={learner.id}
          missionId={MISSION_ID}
          creationId={artifactId}
          band={bandForAge(learner.age)}
          supportLevel={fc.supportLevel}
        />
      ) : null}
    </div>
  );
}
