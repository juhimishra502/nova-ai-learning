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
import { OptionChip, ChoiceCard, ErrorSummary } from "@/components/setup/controls";
import { useAppState } from "@/lib/data/AppStateProvider";
import { bandForAge } from "@/lib/data/bands";
import { LearnerFeedbackPanel } from "@/components/pilot/LearnerFeedbackPanel";
import type { LearnerProfile, MissionSession } from "@/lib/data/types";
import {
  ATTRACTIONS,
  AUDIENCES,
  COLOR_DIRECTIONS,
  EXPERIMENT_VARIABLES,
  FORMATS,
  FRAMEWORK,
  FRAMEWORK_HELP,
  FRAMEWORK_LABELS,
  LABELS,
  LIMITS,
  MAKER_FIELD_LABELS,
  MAKER_FIELDS,
  MISSION_ID,
  MOODS,
  STAGES,
  STAGE_TITLES,
  THEMES,
  type ExperimentVariable,
  type PromptQuestStage,
} from "@/lib/mission/prompt-quest/constants";
import type {
  CreativeIntent,
  PromptComparison,
  PromptExperiment,
  PromptQuestReflection,
  PromptQuestState,
  ResultInspection,
} from "@/lib/mission/prompt-quest/types";
import {
  createPromptQuestSession,
  commitIntent,
  commitFirstPrompt,
  openHint,
  recordInspect,
  recordImprove,
  recordCompare,
  recordExperiment,
  recordReflection,
  validateIntent,
  validateFirstPrompt,
  validateInspect,
  validateImprove,
  validateCompare,
  validateExperiment,
  validateReflection,
  prevStage,
  stageIndex,
} from "@/lib/mission/prompt-quest/session";
import { runExperiment } from "@/lib/mission/prompt-quest/experiment";
import { buildArtifact, buildThinkingTrail } from "@/lib/mission/prompt-quest/artifact";
import { MoonlightPosterPreview } from "./MoonlightPosterPreview";

export function PromptQuestMission() {
  const app = useAppState();

  if (!app.hydrated) {
    return (
      <PageContainer>
        <div role="status" className="py-24 text-center text-ink-muted">
          <span aria-hidden="true" className="nova-animate-float block text-5xl">🌙</span>
          <span className="mt-4 block font-display text-lg">Loading adventure…</span>
        </div>
      </PageContainer>
    );
  }

  const learner = app.state.learners.find((l) => l.id === app.state.activeLearnerId) ?? null;
  if (!learner) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <span aria-hidden="true" className="text-5xl">🧑‍🚀</span>
          <h1 className="mt-4 text-h1 text-ink">Choose a learner first</h1>
          <p className="mt-3 text-ink-muted">Adventures belong to a learner profile.</p>
          <div className="mt-8"><ButtonLink href="/" leadingIcon="🏠">Choose a profile</ButtonLink></div>
        </Card>
      </PageContainer>
    );
  }

  const mine = app.state.sessions.filter(
    (s) => s.learnerId === learner.id && s.missionId === MISSION_ID,
  );
  const active = mine.find((s) => s.status === "in-progress" && s.promptQuest);
  if (active) return <ActiveMission key={active.id} learner={learner} session={active} />;

  const completed = mine
    .filter((s) => s.status === "completed")
    .sort((a, b) => (b.completedAt ?? "").localeCompare(a.completedAt ?? ""));
  if (completed[0]?.promptQuest) {
    return <ActiveMission key={completed[0].id} learner={learner} session={completed[0]} />;
  }

  const support =
    learner.selectedSupportLevels["prompt-design"] ?? learner.defaultSupportLevel;
  const start = () => app.startMission(createPromptQuestSession(learner, support));

  return (
    <PageContainer width="narrow">
      <Card tone="purple" className="text-center">
        <span aria-hidden="true" className="text-6xl">🌙</span>
        <h1 className="mt-4 text-h1 text-ink">Moonlight Market Prompt Quest</h1>
        <p className="mt-3 text-ink-muted">
          Brief an AI Artist to make a poster for tonight&apos;s Moonlight Market.
          You own the creative direction — the AI only knows what you tell it.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <Button size="lg" onClick={start} leadingIcon="🚀">
            {completed.length > 0 ? "Try again" : "Start adventure"}
          </Button>
          <ButtonLink href="/home" variant="ghost" size="lg">Back to home</ButtonLink>
        </div>
      </Card>
    </PageContainer>
  );
}

/* ------------------------------------------------------------------ */

function ActiveMission({ learner, session }: { learner: LearnerProfile; session: MissionSession }) {
  const app = useAppState();
  const router = useRouter();
  const [errors, setErrors] = useState<string[]>([]);
  const [confirmStartOver, setConfirmStartOver] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const finishingRef = useRef(false);

  const rawPq = session.promptQuest;
  const band = bandForAge(learner.age);
  const reduced = learner.accessibility.reducedReadingDensity || learner.preferences.readingSupport;

  if (!rawPq) {
    return (
      <PageContainer width="narrow">
        <Card tone="purple" className="text-center">
          <h1 className="text-h2 text-ink">This adventure needs a restart</h1>
          <p className="mt-3 text-ink-muted">The saved progress couldn&apos;t be read.</p>
          <div className="mt-6">
            <Button onClick={() => {
              const fresh = createPromptQuestSession(learner, learner.defaultSupportLevel);
              app.updateMissionSession(session.id, { promptQuest: fresh.promptQuest, status: "in-progress" });
            }}>Start over</Button>
          </div>
        </Card>
      </PageContainer>
    );
  }

  const pq: PromptQuestState = rawPq;
  const stage = pq.stage;
  const patch = (p: Partial<PromptQuestState>) =>
    app.updateMissionSession(session.id, { promptQuest: { ...pq, ...p } });
  const setIntent = (i: Partial<CreativeIntent>) => patch({ intent: { ...pq.intent, ...i } });

  const showErrors = (errs: string[]) => {
    setErrors(errs);
    if (errs.length) requestAnimationFrame(() => errorRef.current?.focus());
  };

  function onContinue() {
    setErrors([]);
    switch (stage) {
      case "welcome":
        return patch({ stage: "imagine" });
      case "imagine": {
        const errs = validateIntent(pq);
        if (errs.length) return showErrors(errs);
        const { promptQuest, evidence } = commitIntent(pq, learner.id);
        evidence.forEach(app.recordEvidence);
        app.updateMissionSession(session.id, { promptQuest: { ...promptQuest, stage: "first-prompt" } });
        return;
      }
      case "first-prompt": {
        const errs = validateFirstPrompt(pq);
        if (errs.length) return showErrors(errs);
        app.updateMissionSession(session.id, { promptQuest: { ...commitFirstPrompt(pq), stage: "first-result" } });
        return;
      }
      case "first-result":
        return patch({ stage: "inspect" });
      case "inspect": {
        const errs = validateInspect(pq.inspection);
        if (errs.length) return showErrors(errs);
        const { promptQuest, evidence } = recordInspect(pq, pq.inspection!, learner.id);
        evidence.forEach(app.recordEvidence);
        app.updateMissionSession(session.id, { promptQuest: { ...promptQuest, stage: "learn" } });
        return;
      }
      case "learn":
        // Seed improved prompt with the learner's own first prompt (editable).
        return patch({
          stage: "improve",
          improvedPrompt: pq.improvedPrompt.text ? pq.improvedPrompt : { text: pq.firstPrompt.text },
        });
      case "improve": {
        const errs = validateImprove(pq);
        if (errs.length) return showErrors(errs);
        const { promptQuest, evidence } = recordImprove(pq, learner.id);
        evidence.forEach(app.recordEvidence);
        app.updateMissionSession(session.id, { promptQuest: { ...promptQuest, stage: "compare" } });
        return;
      }
      case "compare": {
        const errs = validateCompare(pq.comparison);
        if (errs.length) return showErrors(errs);
        const { promptQuest, evidence } = recordCompare(pq, pq.comparison!, learner.id);
        evidence.forEach(app.recordEvidence);
        app.updateMissionSession(session.id, { promptQuest: { ...promptQuest, stage: "experiment" } });
        return;
      }
      case "experiment": {
        const errs = validateExperiment(pq.experiment);
        if (errs.length) return showErrors(errs);
        const { promptQuest, evidence } = recordExperiment(pq, pq.experiment!, learner.id);
        evidence.forEach(app.recordEvidence);
        app.updateMissionSession(session.id, { promptQuest: { ...promptQuest, stage: "reflect" } });
        return;
      }
      case "reflect": {
        const errs = validateReflection(pq.finalExplanation ?? "", pq.reflection, reduced);
        if (errs.length) return showErrors(errs);
        return finish();
      }
    }
  }

  function finish() {
    if (finishingRef.current) return;
    finishingRef.current = true;
    const reflection: PromptQuestReflection = pq.reflection ?? {
      originalGoal: "", firstPromptMissed: "", aiAssumption: "", improvedChange: "",
      whyVerify: "", ruleNextTime: "", proudOf: "",
    };
    const { promptQuest, evidence } = recordReflection(
      pq, reflection, pq.finalExplanation ?? "", pq.finalTitle ?? pq.intent.eventName, learner.id,
    );
    evidence.forEach(app.recordEvidence);
    const trail = buildThinkingTrail(promptQuest);
    const artifact = buildArtifact(promptQuest, learner.id, session.id, trail.id);
    app.saveArtifact(artifact);
    app.updateMissionSession(session.id, {
      promptQuest: { ...promptQuest, stage: "complete", artifactId: artifact.id },
      thinkingTrail: trail,
      status: "completed",
    });
    app.completeMission(session.id, "ai-adventure");
  }

  function onBack() {
    setErrors([]);
    if (stage === "welcome") return router.push("/home");
    patch({ stage: prevStage(stage) });
  }

  const total = STAGES.length;
  const stepNum = stageIndex(stage) + 1;

  const onHint = (s: PromptQuestStage, lvl: 1 | 2 | 3) => {
    const { promptQuest, evidence } = openHint(pq, s, lvl, learner.id);
    evidence.forEach(app.recordEvidence);
    if (evidence.length) app.updateMissionSession(session.id, { promptQuest });
  };

  return (
    <PageContainer>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-2xl">🌙</span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">
              Prompt Quest · {STAGE_TITLES[stage]}
            </p>
            <p className="text-sm text-ink-faint">Stage {stepNum} of {total}</p>
          </div>
        </div>
        <div className="flex gap-1">
          <ButtonLink href="/home" variant="ghost" size="sm">Exit</ButtonLink>
          {stage !== "complete" ? (
            <Button variant="ghost" size="sm" onClick={() => setConfirmStartOver(true)}>Start over</Button>
          ) : null}
        </div>
      </header>

      <div className="mb-6">
        <ProgressBar value={stepNum} max={total} tone="purple" label={STAGE_TITLES[stage]} />
      </div>

      <main id="main-content" tabIndex={-1} className="outline-none">
        {stage === "welcome" && <Welcome band={band} />}
        {stage === "imagine" && <Imagine pq={pq} band={band} setIntent={setIntent} />}
        {stage === "first-prompt" && (
          <FirstPrompt pq={pq} setPrompt={(t) => patch({ firstPrompt: { ...pq.firstPrompt, text: t } })} onHint={(l) => onHint("first-prompt", l)} />
        )}
        {stage === "first-result" && <FirstResult pq={pq} band={band} />}
        {stage === "inspect" && <Inspect pq={pq} setInspection={(v) => patch({ inspection: v })} onHint={(l) => onHint("inspect", l)} />}
        {stage === "learn" && <Learn band={band} />}
        {stage === "improve" && (
          <Improve pq={pq} band={band} setPrompt={(t) => patch({ improvedPrompt: { ...pq.improvedPrompt, text: t } })} onHint={(l) => onHint("improve", l)} />
        )}
        {stage === "compare" && <Compare pq={pq} setComparison={(v) => patch({ comparison: v })} />}
        {stage === "experiment" && <Experiment pq={pq} setExperiment={(v) => patch({ experiment: v })} />}
        {stage === "reflect" && <Reflect pq={pq} reduced={reduced} setReflection={(v) => patch({ reflection: v })} setFinal={(t) => patch({ finalExplanation: t })} />}
        {stage === "complete" && <Complete learner={learner} session={session} band={band} />}
      </main>

      {errors.length > 0 ? <div className="mt-6"><ErrorSummary ref={errorRef} errors={errors} /></div> : null}

      {stage !== "complete" ? (
        <footer className="mt-8 flex items-center justify-between gap-3">
          <Button variant="secondary" onClick={onBack} leadingIcon="←">{stage === "welcome" ? "Exit" : "Back"}</Button>
          <Button onClick={onContinue} trailingIcon="→">{stage === "reflect" ? "Finish & save" : "Continue"}</Button>
        </footer>
      ) : null}

      <Modal
        open={confirmStartOver}
        onClose={() => setConfirmStartOver(false)}
        title="Start this adventure over?"
        description="This clears your current Prompt Quest progress. Saved creations are kept."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmStartOver(false)}>Keep going</Button>
            <Button variant="danger" onClick={() => {
              const fresh = createPromptQuestSession(learner, pq.supportLevel);
              app.updateMissionSession(session.id, { promptQuest: fresh.promptQuest, status: "in-progress" });
              setConfirmStartOver(false);
            }}>Yes, start over</Button>
          </>
        }
      />
    </PageContainer>
  );
}

/* --------------------------- Stage views --------------------------- */

function Welcome({ band }: { band: string }) {
  return (
    <Card tone="purple">
      <div className="grid gap-6 md:grid-cols-2">
        <div>
          <Badge tone="purple" icon="🌙">Tonight on Planet Glacia</Badge>
          <h1 className="mt-4 text-h1 text-ink">The Moonlight Market needs a poster</h1>
          <p className="mt-3 text-ink-muted">
            {band === "maker-lab"
              ? "Client brief: brief an AI Artist to produce a poster that attracts the intended audience while keeping the event facts accurate. You own the creative direction."
              : "You'll brief an AI Artist to design the poster. The AI Artist only knows what you tell it — and it can make assumptions."}
          </p>
          <ul className="mt-4 flex flex-col gap-2 text-ink-muted">
            <li className="flex gap-2"><span aria-hidden="true" className="text-cyan-300">◆</span> An attractive poster can still show wrong information.</li>
            <li className="flex gap-2"><span aria-hidden="true" className="text-cyan-300">◆</span> You must verify the important details yourself.</li>
          </ul>
        </div>
        <div className="grid place-items-center rounded-card bg-space-900/50 p-6 text-7xl" aria-hidden="true">🌙🎪</div>
      </div>
    </Card>
  );
}

function EnumSelect<T extends string>({ label, value, options, labels, onChange }: {
  label: string; value: T; options: readonly T[]; labels: Record<T, string>; onChange: (v: T) => void;
}) {
  return (
    <SelectField label={label} value={value} options={options.map((o) => ({ value: o, label: labels[o] }))} onChange={(e) => onChange(e.target.value as T)} />
  );
}

function Imagine({ pq, band, setIntent }: { pq: PromptQuestState; band: string; setIntent: (i: Partial<CreativeIntent>) => void }) {
  const i = pq.intent;
  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink-muted">
        {band === "discovery" ? "Decide what you want the poster to say. This is YOUR idea — the AI hasn't helped yet."
          : "Set your creative direction. Nova won't choose it for you."}
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <EnumSelect label="Market theme" value={i.theme} options={THEMES} labels={LABELS.theme} onChange={(v) => setIntent({ theme: v })} />
        <EnumSelect label="Intended audience" value={i.audience} options={AUDIENCES} labels={LABELS.audience} onChange={(v) => setIntent({ audience: v })} />
        <EnumSelect label="Main attraction" value={i.mainAttraction} options={ATTRACTIONS} labels={LABELS.attraction} onChange={(v) => setIntent({ mainAttraction: v })} />
        <EnumSelect label="Secondary attraction" value={i.secondaryAttraction} options={ATTRACTIONS} labels={LABELS.attraction} onChange={(v) => setIntent({ secondaryAttraction: v })} />
        <EnumSelect label="Mood" value={i.mood} options={MOODS} labels={LABELS.mood} onChange={(v) => setIntent({ mood: v })} />
        <EnumSelect label="Color direction" value={i.colorDirection} options={COLOR_DIRECTIONS} labels={LABELS.color} onChange={(v) => setIntent({ colorDirection: v })} />
        <EnumSelect label="Format" value={i.format} options={FORMATS} labels={LABELS.format} onChange={(v) => setIntent({ format: v })} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label="Event name" value={i.eventName} maxLength={LIMITS.short} onChange={(e) => setIntent({ eventName: e.target.value })} placeholder="Moonlight Market" required />
        <TextField label="Location" value={i.location} maxLength={LIMITS.short} onChange={(e) => setIntent({ location: e.target.value })} placeholder="Frost Plaza" required />
        <TextField label="Time" value={i.time} maxLength={LIMITS.short} onChange={(e) => setIntent({ time: e.target.value })} placeholder="8:00 PM" required />
      </div>
      <TextField label="Important instruction (optional)" value={i.importantInstruction} maxLength={LIMITS.short} onChange={(e) => setIntent({ importantInstruction: e.target.value })} placeholder="e.g. free entry" />
      <label className="flex flex-col gap-1.5">
        <span className="font-display font-semibold text-ink">One original creative idea of your own <span className="text-cyan-300">*</span></span>
        <textarea value={i.originalIdea} maxLength={LIMITS.explanation} onChange={(e) => setIntent({ originalIdea: e.target.value })} rows={3}
          placeholder="Your own idea for the poster — the AI hasn't suggested anything yet."
          className="w-full rounded-field bg-space-900/70 p-4 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
      </label>
    </div>
  );
}

function HintBox({ support, stage, history, onHint, hints }: {
  support: string; stage: PromptQuestStage; history: PromptQuestState["hintHistory"]; onHint: (l: 1 | 2 | 3) => void; hints: Record<1 | 2 | 3, string>;
}) {
  if (support === "challenge") return null;
  const opened = (l: 1 | 2 | 3) => history.some((h) => h.stage === stage && h.level === l);
  return (
    <Card tone="cyan">
      <h3 className="text-h3 text-ink">Need a nudge?</h3>
      <p className="mt-1 text-sm text-ink-muted">Hints ask questions — they never write the prompt for you.</p>
      <div className="mt-3 flex flex-col gap-2">
        {([1, 2, 3] as const).map((l) => (
          <div key={l}>
            {opened(l) ? <p className="rounded-field bg-space-900/60 p-3 text-sm text-ink">{hints[l]}</p>
              : <Button variant="secondary" size="sm" onClick={() => onHint(l)}>Show hint {l}</Button>}
          </div>
        ))}
      </div>
    </Card>
  );
}

const FIRST_PROMPT_HINTS: Record<1 | 2 | 3, string> = {
  1: "What information does a poster need so a stranger could attend the event?",
  2: "Think about the 'Important details' — the name, place, and time must be exact.",
  3: "Example fragment: 'a poster for … at [place] at [time]'. Fill it in your own words.",
};

function FirstPrompt({ pq, setPrompt, onHint }: { pq: PromptQuestState; setPrompt: (t: string) => void; onHint: (l: 1 | 2 | 3) => void }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <p className="text-ink-muted">
          Write your first prompt for the AI Artist, in your own words. There&apos;s no
          score — a clear first prompt is great. Nova won&apos;t write it for you.
        </p>
        <label className="flex flex-col gap-1.5">
          <span className="font-display font-semibold text-ink">Your first prompt <span className="text-cyan-300">*</span></span>
          <textarea value={pq.firstPrompt.text} maxLength={LIMITS.prompt} onChange={(e) => setPrompt(e.target.value)} rows={5}
            placeholder="Describe the poster you want the AI Artist to make…"
            className="w-full rounded-field bg-space-900/70 p-4 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
        </label>
      </div>
      <HintBox support={pq.supportLevel} stage="first-prompt" history={pq.hintHistory} onHint={onHint} hints={FIRST_PROMPT_HINTS} />
    </div>
  );
}

function FirstResult({ pq, band }: { pq: PromptQuestState; band: string }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>{pq.firstResult ? <MoonlightPosterPreview result={pq.firstResult} className={band === "discovery" ? "max-w-md" : ""} /> : null}</Card>
      <div className="flex flex-col gap-3">
        <p className="text-ink-muted">
          Here&apos;s the AI Artist&apos;s first poster — built only from what your prompt
          said. Look closely: does everything match what you meant? On the next
          step you&apos;ll inspect it.
        </p>
        <Card tone="purple" className="text-sm text-ink-muted">
          Remember: an attractive poster can still show wrong information.
        </Card>
      </div>
    </div>
  );
}

function DetailLists({ pq }: { pq: PromptQuestState }) {
  const r = pq.firstResult;
  if (!r) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Card tone="cyan">
        <p className="text-sm font-semibold text-cyan-300">Taken from your prompt</p>
        <ul className="mt-1 list-disc pl-5 text-sm text-ink-muted">
          {r.fromPrompt.length ? r.fromPrompt.map((f) => <li key={f}>{f}</li>) : <li>Nothing detected yet</li>}
        </ul>
      </Card>
      <Card tone="purple">
        <p className="text-sm font-semibold text-warning">Assumed by the AI Artist</p>
        <ul className="mt-1 list-disc pl-5 text-sm text-ink-muted">
          {r.assumptions.length ? r.assumptions.map((f) => <li key={f}>{f}</li>) : <li>No assumptions — you were thorough!</li>}
        </ul>
      </Card>
    </div>
  );
}

function Inspect({ pq, setInspection, onHint }: { pq: PromptQuestState; setInspection: (v: ResultInspection) => void; onHint: (l: 1 | 2 | 3) => void }) {
  const ins: ResultInspection = pq.inspection ?? { matches: "", missingOrInvented: "", invented: "", needsVerification: "", wouldChange: "" };
  const set = (p: Partial<ResultInspection>) => setInspection({ ...ins, ...p });
  const field = (label: string, key: keyof ResultInspection, req = false, ph = "") => (
    <label className="flex flex-col gap-1.5">
      <span className="font-display font-semibold text-ink">{label} {req ? <span className="text-cyan-300">*</span> : null}</span>
      <textarea value={ins[key]} maxLength={LIMITS.explanation} onChange={(e) => set({ [key]: e.target.value } as Partial<ResultInspection>)} rows={2} placeholder={ph}
        className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
    </label>
  );
  return (
    <div className="flex flex-col gap-5">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>{pq.firstResult ? <MoonlightPosterPreview result={pq.firstResult} /> : null}</Card>
        <DetailLists pq={pq} />
      </div>
      <p className="text-ink-muted">Inspect the result. Answer in your own words — try before opening a hint.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {field("What matches your idea?", "matches", true, "One thing that's right.")}
        {field("What is missing or unsupported?", "missingOrInvented", true, "One missing or invented detail.")}
        {field("Which detail did the AI invent?", "invented", false)}
        {field("Which detail needs verification?", "needsVerification", false)}
      </div>
      {field("What would you change?", "wouldChange", true, "Explain your reasoning.")}
      <HintBox support={pq.supportLevel} stage="inspect" history={pq.hintHistory} onHint={onHint} hints={{
        1: "What information does the poster still need to be trustworthy?",
        2: "Compare each 'Assumed' item to your committed intent.",
        3: "Example: if the time was assumed, that's a detail to verify and fix.",
      }} />
    </div>
  );
}

function Learn({ band }: { band: string }) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-ink-muted">A clear prompt usually has four parts:</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {FRAMEWORK.map((c) => (
          <Card key={c} tone="cyan">
            <h3 className="text-h3 text-ink">{FRAMEWORK_LABELS[c]}</h3>
            <p className="mt-1 text-sm text-ink-muted">{FRAMEWORK_HELP[c]}</p>
          </Card>
        ))}
      </div>
      {band === "maker-lab" ? (
        <Card tone="purple">
          <h3 className="text-h3 text-ink">Maker Lab: also consider</h3>
          <ul className="mt-2 list-disc pl-5 text-sm text-ink-muted">
            {MAKER_FIELDS.map((f) => <li key={f}>{MAKER_FIELD_LABELS[f]}</li>)}
          </ul>
        </Card>
      ) : null}
      <Card tone="default" className="text-sm text-ink-muted">
        Clear prompts improve relevance — but they never guarantee truth. You
        still verify the important facts.
      </Card>
    </div>
  );
}

function Improve({ pq, band, setPrompt, onHint }: { pq: PromptQuestState; band: string; setPrompt: (t: string) => void; onHint: (l: 1 | 2 | 3) => void }) {
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="flex flex-col gap-4">
        <p className="text-ink-muted">
          Improve your own prompt using the framework. Make at least one
          meaningful change — this is your writing, not Nova&apos;s.
        </p>
        <label className="flex flex-col gap-1.5">
          <span className="font-display font-semibold text-ink">Your improved prompt <span className="text-cyan-300">*</span></span>
          <textarea value={pq.improvedPrompt.text} maxLength={LIMITS.prompt} onChange={(e) => setPrompt(e.target.value)} rows={6}
            className="w-full rounded-field bg-space-900/70 p-4 text-base text-ink ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
        </label>
        <details className="rounded-field bg-space-900/50 p-3 text-sm text-ink-muted ring-1 ring-border">
          <summary className="cursor-pointer font-display font-semibold text-ink">Your first prompt (kept for reference)</summary>
          <p className="mt-2">{pq.firstPrompt.text}</p>
        </details>
        {band === "maker-lab" ? (
          <Card tone="default" className="text-sm text-ink-muted">
            Tip: add output format, priority order, constraints, negative
            constraints (avoid…), and a verification instruction.
          </Card>
        ) : null}
      </div>
      <HintBox support={pq.supportLevel} stage="improve" history={pq.hintHistory} onHint={onHint} hints={{
        1: "Which missing detail from your inspection should you add first?",
        2: "Use the 'Important details' category to pin the exact name, place, and time.",
        3: "Example fragment: 'Make sure the time reads exactly 8:00 PM.'",
      }} />
    </div>
  );
}

function PosterPair({ pq }: { pq: PromptQuestState }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Card tone="default">
        <Badge tone="neutral">First poster</Badge>
        {pq.firstResult ? <MoonlightPosterPreview result={pq.firstResult} /> : null}
        <p className="mt-2 text-sm text-ink-muted">Assumptions: {pq.firstResult?.assumptions.join(", ") || "none"}</p>
      </Card>
      <Card tone="cyan">
        <Badge tone="cyan">Improved poster</Badge>
        {pq.secondResult ? <MoonlightPosterPreview result={pq.secondResult} /> : null}
        <p className="mt-2 text-sm text-ink-muted">Assumptions: {pq.secondResult?.assumptions.join(", ") || "none"}</p>
      </Card>
    </div>
  );
}

function Compare({ pq, setComparison }: { pq: PromptQuestState; setComparison: (v: PromptComparison) => void }) {
  const c: PromptComparison = pq.comparison ?? { betterMatch: "second", whatChanged: "", detailImproved: "", stillWrong: "", removedAllRisk: "no", wouldUse: "second", why: "" };
  const set = (p: Partial<PromptComparison>) => setComparison({ ...c, ...p });
  return (
    <div className="flex flex-col gap-5">
      <PosterPair pq={pq} />
      <p className="text-ink-muted">You choose which poster to use — you don&apos;t have to pick the second one.</p>
      <fieldset>
        <legend className="mb-2 font-display font-semibold text-ink">Which poster would you use?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <ChoiceCard name="use" value="first" checked={c.wouldUse === "first"} onSelect={() => set({ wouldUse: "first" })} title="First poster" />
          <ChoiceCard name="use" value="second" checked={c.wouldUse === "second"} onSelect={() => set({ wouldUse: "second" })} title="Improved poster" />
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5">
        <span className="font-display font-semibold text-ink">What changed between them? <span className="text-cyan-300">*</span></span>
        <textarea value={c.whatChanged} maxLength={LIMITS.explanation} onChange={(e) => set({ whatChanged: e.target.value })} rows={2}
          className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
      </label>
      <fieldset>
        <legend className="mb-2 font-display font-semibold text-ink">Did clearer instructions remove every risk?</legend>
        <div className="flex gap-2">
          <OptionChip selected={c.removedAllRisk === "no"} onToggle={() => set({ removedAllRisk: "no" })}>No — I still verify</OptionChip>
          <OptionChip selected={c.removedAllRisk === "yes"} onToggle={() => set({ removedAllRisk: "yes" })}>Yes</OptionChip>
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5">
        <span className="font-display font-semibold text-ink">Why would you use that poster? <span className="text-cyan-300">*</span></span>
        <textarea value={c.why} maxLength={LIMITS.explanation} onChange={(e) => set({ why: e.target.value })} rows={2}
          className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
      </label>
    </div>
  );
}

function Experiment({ pq, setExperiment }: { pq: PromptQuestState; setExperiment: (v: PromptExperiment) => void }) {
  const base = pq.secondResult;
  const e: PromptExperiment = pq.experiment ?? { variable: "color", newValue: "", prediction: "", changedAsPredicted: "", changedUnexpectedly: "", stayedSame: "", taught: "" };
  const set = (p: Partial<PromptExperiment>) => setExperiment({ ...e, ...p });

  const valueOptions = (v: ExperimentVariable): { value: string; label: string }[] => {
    switch (v) {
      case "audience": return AUDIENCES.map((a) => ({ value: LABELS.audience[a], label: LABELS.audience[a] }));
      case "style": return MOODS.map((m) => ({ value: LABELS.mood[m], label: LABELS.mood[m] }));
      case "color": return COLOR_DIRECTIONS.map((c) => ({ value: c, label: LABELS.color[c] }));
      case "format": return FORMATS.map((f) => ({ value: f, label: LABELS.format[f] }));
      default: return [];
    }
  };
  const needsValue = ["audience", "style", "color", "format"].includes(e.variable);

  return (
    <div className="flex flex-col gap-5">
      <p className="text-ink-muted">
        Change ONE thing to see how the AI Artist responds. This shows how THIS
        simulator behaves — not a rule about every AI.
      </p>
      <fieldset>
        <legend className="mb-2 font-display font-semibold text-ink">Choose one variable to change</legend>
        <div className="flex flex-wrap gap-2">
          {EXPERIMENT_VARIABLES.map((v) => (
            <OptionChip key={v} selected={e.variable === v} onToggle={() => set({ variable: v, newValue: "", result: undefined })}>{LABELS.variable[v]}</OptionChip>
          ))}
        </div>
      </fieldset>
      {needsValue ? (
        <SelectField label={`New ${LABELS.variable[e.variable].toLowerCase()}`} placeholder="Choose a new value"
          value={e.newValue} options={valueOptions(e.variable)} onChange={(ev) => set({ newValue: ev.target.value, result: undefined })} />
      ) : e.variable === "important-detail" ? (
        <TextField label="New important detail" value={e.newValue} maxLength={LIMITS.short} onChange={(ev) => set({ newValue: ev.target.value, result: undefined })} />
      ) : (
        <p className="text-sm text-ink-muted">This swaps your main and secondary attraction priority.</p>
      )}
      <label className="flex flex-col gap-1.5">
        <span className="font-display font-semibold text-ink">What do you predict will change? <span className="text-cyan-300">*</span></span>
        <textarea value={e.prediction} maxLength={LIMITS.explanation} onChange={(ev) => set({ prediction: ev.target.value })} rows={2}
          className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
      </label>
      {!e.result ? (
        <div>
          <Button leadingIcon="🧪" disabled={!e.prediction.trim() || (needsValue && !e.newValue) || !base}
            onClick={() => base && set({ result: runExperiment(base, e.variable, e.variable === "priority" ? "swap" : e.newValue) })}>
            Run experiment
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <Card><MoonlightPosterPreview result={e.result} /></Card>
          <div className="grid gap-4 sm:grid-cols-2">
            {(["changedAsPredicted", "changedUnexpectedly", "stayedSame", "taught"] as const).map((k) => (
              <label key={k} className="flex flex-col gap-1.5">
                <span className="font-display font-semibold text-ink">
                  {k === "changedAsPredicted" ? "What changed as predicted?" : k === "changedUnexpectedly" ? "What changed unexpectedly?" : k === "stayedSame" ? "What stayed the same?" : "What did this teach you?"}
                </span>
                <textarea value={e[k]} maxLength={LIMITS.explanation} onChange={(ev) => set({ [k]: ev.target.value } as Partial<PromptExperiment>)} rows={2}
                  className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Reflect({ pq, reduced, setReflection, setFinal }: { pq: PromptQuestState; reduced: boolean; setReflection: (v: PromptQuestReflection) => void; setFinal: (t: string) => void }) {
  const r: PromptQuestReflection = pq.reflection ?? { originalGoal: "", firstPromptMissed: "", aiAssumption: "", improvedChange: "", whyVerify: "", ruleNextTime: "", proudOf: "" };
  const set = (p: Partial<PromptQuestReflection>) => setReflection({ ...r, ...p });
  const q = (label: string, key: keyof PromptQuestReflection, req = false) => (
    <label className="flex flex-col gap-1.5">
      <span className="font-display font-semibold text-ink">{label} {req ? <span className="text-cyan-300">*</span> : null}</span>
      <textarea value={r[key]} maxLength={LIMITS.reflectionField} onChange={(e) => set({ [key]: e.target.value } as Partial<PromptQuestReflection>)} rows={reduced ? 1 : 2}
        className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
    </label>
  );
  return (
    <div className="flex flex-col gap-4">
      <p className="text-ink-muted">{reduced ? "Short answers are fine." : "Reflect on what you learned about prompting."}</p>
      {!reduced ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {q("What was your original goal?", "originalGoal")}
          {q("What did your first prompt miss?", "firstPromptMissed")}
          {q("What assumption did the AI Artist make?", "aiAssumption")}
          {q("What prompting rule will you use next time?", "ruleNextTime")}
        </div>
      ) : null}
      {q("Why must you still verify AI output?", "whyVerify", true)}
      <label className="flex flex-col gap-1.5">
        <span className="font-display font-semibold text-ink">Final explanation <span className="text-cyan-300">*</span></span>
        <textarea value={pq.finalExplanation ?? ""} maxLength={LIMITS.explanation} onChange={(e) => setFinal(e.target.value)} rows={reduced ? 2 : 4}
          placeholder={reduced ? "A sentence or two is great." : "Explain what you made and what you learned."}
          className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
      </label>
    </div>
  );
}

function Complete({ learner, session, band }: { learner: LearnerProfile; session: MissionSession; band: string }) {
  const app = useAppState();
  const pq = session.promptQuest!;
  const powers = app.getThinkingPowers(learner.id).filter((p) => p.observationCount > 0);
  const streak = app.getStreak(learner.id);
  const finalResult = pq.finalPoster === "first" ? pq.firstResult : pq.secondResult;
  const celebrate = band === "discovery" && !learner.accessibility.reducedMotion;

  return (
    <div className="flex flex-col gap-6">
      <Card tone="purple" className="text-center">
        <span aria-hidden="true" className={"text-6xl " + (celebrate ? "nova-animate-float inline-block" : "")}>🎉🌙</span>
        <h1 className="mt-3 text-h1 text-ink">Great briefing, {learner.displayName}!</h1>
        <p className="mt-2 text-ink-muted">
          {band === "maker-lab" ? "Portfolio case study saved: you directed the AI and verified the result."
            : "You directed the AI Artist — and checked its work."}
        </p>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>{finalResult ? <MoonlightPosterPreview result={finalResult} /> : null}</Card>
        <Card>
          <h2 className="text-h3 text-ink">Main lesson</h2>
          <p className="mt-2 text-ink-muted">Clear prompts improve relevance, but never guarantee truth — you must verify important details.</p>
          <p className="mt-3 text-sm text-ink-muted">Assumptions the AI Artist made: {finalResult?.assumptions.join(", ") || "none"}</p>
          <div className="mt-4">
            <p className="text-sm font-semibold text-cyan-300">Thinking Powers practised</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {powers.length ? powers.map((p) => <Badge key={p.id} tone="cyan">{p.label}</Badge>) : <span className="text-sm text-ink-muted">Recorded from this mission.</span>}
            </div>
            <p className="mt-3 text-sm text-ink-muted">🔥 Streak: {streak} {streak === 1 ? "day" : "days"}</p>
          </div>
        </Card>
      </div>
      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        {pq.artifactId ? <ButtonLink href={`/creations/${pq.artifactId}`} leadingIcon="🎨">View creation</ButtonLink> : null}
        <Button variant="secondary" onClick={() => app.startMission(createPromptQuestSession(learner, pq.supportLevel))}>Start again</Button>
        <ButtonLink href="/home" variant="ghost">Return home</ButtonLink>
        <ButtonLink href="/missions" variant="ghost">Try another mission</ButtonLink>
      </div>

      {pq.artifactId ? (
        <LearnerFeedbackPanel
          learnerId={learner.id}
          missionId={MISSION_ID}
          creationId={pq.artifactId}
          band={bandForAge(learner.age)}
          supportLevel={pq.supportLevel}
        />
      ) : null}
    </div>
  );
}
