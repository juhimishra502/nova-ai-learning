"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SetupContainer } from "@/components/setup/SetupContainer";
import {
  ChoiceCard,
  ErrorSummary,
  OptionChip,
  ToggleRow,
} from "@/components/setup/controls";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAppState } from "@/lib/data/AppStateProvider";
import { useSetupDraft } from "@/components/setup/SetupDraftProvider";
import { requiresGuardian } from "@/lib/data/age";
import { clampAge, bandForAge, BAND_LABELS } from "@/lib/data/bands";
import { personalize } from "@/lib/data/personalize";
import { createLearnerProfile } from "@/lib/data/factories";
import {
  buildCalibrationEvidence,
  buildLearnerInputFromDraft,
} from "@/lib/data/setupDraft";
import {
  DAILY_GOAL_OPTIONS,
  PROJECT_FORMAT_LABELS,
  SUPPORT_LEVELS,
  type HintPolicy,
  type MascotPresence,
  type PresentationBand,
  type ReadingDensity,
  type SupportLevel,
  type VisualGuidanceLevel,
} from "@/lib/data/constants";

/** Deterministic, incomplete-but-safe Nova suggestion (no live AI). */
const NOVA_SUGGESTION =
  "A chat helper that answers questions about the problem when someone types them in.";
const NOVA_HINT =
  "Tip: think about WHO will use your helper and the ONE moment it helps them most.";

const CALIB_STEPS = [
  {
    field: "problem" as const,
    eyebrow: "1 · Choose a problem",
    title: "Pick a problem to solve",
    intro:
      "First, choose a small problem at your school or in your community. There are no wrong choices.",
    prompt: "What problem would you like an AI helper to help with?",
    placeholder: "e.g. People forget where the lost-and-found box is.",
    required: true,
  },
  {
    field: "helperIdea" as const,
    eyebrow: "2 · Your idea first",
    title: "Design your AI helper",
    intro:
      "Before Nova says anything, describe YOUR idea. This is your idea, not the AI's.",
    prompt: "Describe your AI helper in a sentence or two.",
    placeholder: "e.g. A helper that shows a map to the nearest lost-and-found.",
    required: true,
  },
  {
    field: "decision" as const,
    eyebrow: "3 · Explain a choice",
    title: "Explain one decision",
    intro:
      "Explaining your thinking helps you learn. Tell Nova about one choice you made.",
    prompt: "Why did you design it that way?",
    placeholder: "e.g. I used a map because pictures are easier than words.",
    required: true,
  },
] as const;

type Phase = "calibrate" | "preview";

export default function CalibrationPage() {
  const router = useRouter();
  const {
    state,
    hydrated,
    createLearner,
    linkLearnerToParent,
    selectActiveLearner,
    recordEvidence,
  } = useAppState();
  const { draft, update, updateLearner, updateLearnSupport, updateCalibration, clear } =
    useSetupDraft();

  const [phase, setPhase] = useState<Phase>("calibrate");
  const [calibStep, setCalibStep] = useState(0);
  const [errors, setErrors] = useState<string[]>([]);
  const errorRef = useRef<HTMLDivElement>(null);
  const finishingRef = useRef(false);
  const [finishing, setFinishing] = useState(false);

  const c = draft.calibration;
  const band: PresentationBand = draft.age ? bandForAge(draft.age) : "studio";

  // Build a preview learner + decision (deterministic; ignores id).
  const learnerKey = JSON.stringify(draft.learner);
  const previewLearner = useMemo(() => {
    const age = clampAge(draft.age ?? 18);
    return createLearnerProfile(buildLearnerInputFromDraft(draft, age, null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft.age, learnerKey]);

  const decision = useMemo(
    () => personalize({ learner: previewLearner, domain: "ai-awareness" }),
    [previewLearner],
  );

  if (!hydrated) {
    return (
      <div className="grid min-h-dvh place-items-center text-ink-muted">
        <span className="font-display text-lg">Loading Tune Nova to Me…</span>
      </div>
    );
  }

  // -- Calibration phase ----------------------------------------------------
  const TOTAL_CALIB = 8;

  function textFieldValue(field: (typeof CALIB_STEPS)[number]["field"]): string {
    return c[field];
  }

  function calibContinue() {
    setErrors([]);
    // Steps 0-2 are the text-answer steps with required validation.
    if (calibStep <= 2) {
      const meta = CALIB_STEPS[calibStep];
      if (meta.required && !textFieldValue(meta.field).trim()) {
        const err = ["Add a short answer to continue. There are no wrong answers."];
        setErrors(err);
        requestAnimationFrame(() => errorRef.current?.focus());
        return;
      }
    }
    if (calibStep === TOTAL_CALIB - 1) {
      setPhase("preview");
      return;
    }
    setCalibStep((s) => s + 1);
  }

  function calibBack() {
    setErrors([]);
    if (calibStep === 0) {
      router.push("/setup/learner");
      return;
    }
    setCalibStep((s) => s - 1);
  }

  function finish() {
    if (finishingRef.current) return; // prevent duplicate on double-click
    finishingRef.current = true;
    setFinishing(true);

    const age = clampAge(draft.age ?? 18);
    let parentId = draft.parentId;
    if (!parentId && requiresGuardian(age) && state.parents.length > 0) {
      parentId = state.parents[0].id;
    }

    let learnerId = draft.createdLearnerId;
    if (!learnerId) {
      const learner = createLearnerProfile(
        buildLearnerInputFromDraft(draft, age, parentId),
      );
      learnerId = learner.id;
      createLearner(learner);
      if (parentId) linkLearnerToParent(learner.id, parentId);
      buildCalibrationEvidence(draft, learner.id).forEach((e) =>
        recordEvidence(e),
      );
      update({ createdLearnerId: learner.id });
    }

    selectActiveLearner(learnerId);
    clear();
    router.push("/home");
  }

  if (phase === "preview") {
    return (
      <PreviewPhase
        band={band}
        decision={{
          presentationBand: decision.presentationBand,
          readingDensity: decision.readingDensity,
          visualGuidance: decision.visualGuidance,
          mascotPresence: decision.mascotPresence,
          supportLevel: decision.supportLevel,
          hintPolicy: decision.hintPolicy,
          formats: previewLearner.preferredProjectFormats,
          dailyGoal: previewLearner.preferences.dailyGoalMinutes,
          reasons: Object.fromEntries(
            decision.explanations.map((e) => [e.decision, e.reason]),
          ),
        }}
        supportLevel={draft.learner.supportLevel}
        onSupport={(v) => updateLearner({ supportLevel: v })}
        readingSupport={draft.learner.learnSupport.reducedReadingDensity}
        onReading={(v) => updateLearnSupport({ reducedReadingDensity: v })}
        visualInstructions={draft.learner.learnSupport.visualInstructions}
        onVisual={(v) => updateLearnSupport({ visualInstructions: v })}
        dailyGoal={draft.learner.dailyGoalMinutes}
        onDailyGoal={(m) => updateLearner({ dailyGoalMinutes: m })}
        finishing={finishing}
        onBack={() => setPhase("calibrate")}
        onFinish={finish}
      />
    );
  }

  const meta = calibStep <= 2 ? CALIB_STEPS[calibStep] : null;

  return (
    <SetupContainer
      eyebrow="Tune Nova to Me"
      title={calibStepTitle(calibStep)}
      step={calibStep + 1}
      totalSteps={TOTAL_CALIB}
      onBack={calibBack}
      backLabel={calibStep === 0 ? "Back" : "Back"}
      onContinue={calibContinue}
      continueLabel={calibStep === TOTAL_CALIB - 1 ? "See my Nova setup" : "Continue"}
      banner={<ErrorSummary ref={errorRef} errors={errors} />}
    >
      <div className="mb-5 flex items-center gap-2 rounded-field bg-purple-400/10 p-3 text-ink-muted ring-1 ring-purple-400/20">
        <span aria-hidden="true" className="text-xl">
          🪐
        </span>
        This isn&apos;t a test — there&apos;s no score and no pass or fail. It just
        helps Nova get to know how you like to work.
      </div>

      {meta ? (
        <div className="flex flex-col gap-4">
          <p className="text-ink-muted">{meta.intro}</p>
          <label className="flex flex-col gap-1.5">
            <span className="font-display font-semibold text-ink">
              {meta.prompt}
            </span>
            <textarea
              value={textFieldValue(meta.field)}
              onChange={(e) =>
                updateCalibration({ [meta.field]: e.target.value })
              }
              placeholder={meta.placeholder}
              rows={4}
              className="min-h-[6rem] w-full rounded-field bg-space-900/70 p-4 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            />
          </label>
        </div>
      ) : null}

      {calibStep === 3 ? (
        <div className="flex flex-col gap-4">
          <p className="text-ink-muted">
            Stuck or curious? You can ask Nova for one hint. Asking for help is a
            good thing — it doesn&apos;t count against you.
          </p>
          {c.hintUsed ? (
            <Card tone="cyan">
              <p className="text-ink">{NOVA_HINT}</p>
            </Card>
          ) : (
            <Button
              variant="secondary"
              leadingIcon="💡"
              onClick={() => updateCalibration({ hintUsed: true })}
            >
              Show me a hint
            </Button>
          )}
        </div>
      ) : null}

      {calibStep === 4 ? (
        <div className="flex flex-col gap-4">
          <p className="text-ink-muted">
            Now Nova will share ITS idea. Remember: Nova is helpful but not
            perfect — read it carefully.
          </p>
          <Card tone="purple">
            <Badge tone="purple" icon="🤖">
              Nova&apos;s idea
            </Badge>
            <p className="mt-3 text-ink">{NOVA_SUGGESTION}</p>
          </Card>
        </div>
      ) : null}

      {calibStep === 5 ? (
        <div className="flex flex-col gap-4">
          <p className="text-ink-muted">
            Nova&apos;s idea is missing some things on purpose. What did Nova
            forget or get wrong? (Optional, but great practice.)
          </p>
          <Card tone="purple" className="text-sm text-ink-muted">
            Nova said: “{NOVA_SUGGESTION}”
          </Card>
          <textarea
            value={c.aiMissed}
            onChange={(e) => updateCalibration({ aiMissed: e.target.value })}
            placeholder="e.g. It doesn't say who it's for, or what happens if it doesn't know."
            rows={3}
            className="w-full rounded-field bg-space-900/70 p-4 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          />
        </div>
      ) : null}

      {calibStep === 6 ? (
        <div className="flex flex-col gap-4">
          <p className="text-ink-muted">
            Using your own idea and anything Nova missed, make your helper even
            better. (Optional.)
          </p>
          <textarea
            value={c.improvedIdea}
            onChange={(e) => updateCalibration({ improvedIdea: e.target.value })}
            placeholder="e.g. My helper is for new students and shows a map AND asks a teacher if it's unsure."
            rows={3}
            className="w-full rounded-field bg-space-900/70 p-4 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          />
        </div>
      ) : null}

      {calibStep === 7 ? (
        <div className="flex flex-col gap-4">
          <p className="text-ink-muted">
            Last one! How would you like Nova to help you in future missions?
          </p>
          <textarea
            value={c.futureHelp}
            onChange={(e) => updateCalibration({ futureHelp: e.target.value })}
            placeholder="e.g. Give me a hint only when I ask, and let me try first."
            rows={3}
            className="w-full rounded-field bg-space-900/70 p-4 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          />
        </div>
      ) : null}
    </SetupContainer>
  );
}

function calibStepTitle(step: number): string {
  const titles = [
    "Pick a problem to solve",
    "Design your AI helper",
    "Explain one decision",
    "Want a hint?",
    "Here's Nova's idea",
    "What did Nova miss?",
    "Make your idea even better",
    "How should Nova help you?",
  ];
  return titles[step] ?? "Tune Nova to Me";
}

/* --------------------------- Preview phase --------------------------- */

const READING_LABEL: Record<ReadingDensity, string> = {
  minimal: "Just the essentials",
  short: "Short and simple",
  medium: "A balanced amount",
  full: "Full detail",
};
const VISUAL_LABEL: Record<VisualGuidanceLevel, string> = {
  high: "Lots of visuals",
  medium: "Some visuals",
  low: "Mostly text",
};
const HINT_LABEL: Record<HintPolicy, string> = {
  "progressive-early": "Hints show up early",
  "progressive-standard": "Hints when you're stuck",
  "on-request-only": "Hints only when you ask",
};
const BAND_STYLE: Record<PresentationBand, string> = {
  discovery: "Playful and guided",
  studio: "Creative studio",
  "maker-lab": "Focused maker lab",
};
const MASCOT_LABEL: Record<MascotPresence, string> = {
  high: "Nova coaches often",
  medium: "Nova checks in sometimes",
  minimal: "Nova stays out of the way",
};

function PreviewPhase(props: {
  band: PresentationBand;
  decision: {
    presentationBand: PresentationBand;
    readingDensity: ReadingDensity;
    visualGuidance: VisualGuidanceLevel;
    mascotPresence: MascotPresence;
    supportLevel: SupportLevel;
    hintPolicy: HintPolicy;
    formats: string[];
    dailyGoal: number;
    reasons: Record<string, string>;
  };
  supportLevel: SupportLevel;
  onSupport: (v: SupportLevel) => void;
  readingSupport: boolean;
  onReading: (v: boolean) => void;
  visualInstructions: boolean;
  onVisual: (v: boolean) => void;
  dailyGoal: number;
  onDailyGoal: (m: number) => void;
  finishing: boolean;
  onBack: () => void;
  onFinish: () => void;
}) {
  const d = props.decision;
  const rows: { label: string; value: string; reason?: string }[] = [
    {
      label: "Presentation style",
      value: `${BAND_STYLE[d.presentationBand]} (${BAND_LABELS[d.presentationBand]})`,
      reason: d.reasons.presentationBand,
    },
    {
      label: "Support level",
      value: d.supportLevel[0].toUpperCase() + d.supportLevel.slice(1),
      reason: d.reasons.supportLevel,
    },
    {
      label: "Project types",
      value:
        d.formats
          .map((f) => PROJECT_FORMAT_LABELS[f as keyof typeof PROJECT_FORMAT_LABELS] ?? f)
          .join(", ") || "We'll suggest a few to start",
      reason: d.reasons.recommendedProjectFormats,
    },
    {
      label: "Reading amount",
      value: READING_LABEL[d.readingDensity],
      reason: d.reasons.readingDensity,
    },
    {
      label: "Visuals",
      value: VISUAL_LABEL[d.visualGuidance],
      reason: d.reasons.visualGuidance,
    },
    {
      label: "Hints",
      value: HINT_LABEL[d.hintPolicy],
      reason: d.reasons.hintPolicy,
    },
    { label: "Nova's presence", value: MASCOT_LABEL[d.mascotPresence] },
    { label: "Daily goal", value: `${d.dailyGoal} minutes a day` },
  ];

  return (
    <SetupContainer
      eyebrow="Your Nova setup"
      title="Here's how Nova is tuned to you"
      subtitle="You can change anything below now, or later in settings."
    >
      <ul className="flex flex-col gap-3">
        {rows.map((r) => (
          <li
            key={r.label}
            className="rounded-card bg-surface/70 p-4 ring-1 ring-border"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-display font-semibold text-ink">
                {r.label}
              </span>
              <span className="text-cyan-200">{r.value}</span>
            </div>
            {r.reason ? (
              <p className="mt-1 text-sm text-ink-muted">{r.reason}</p>
            ) : null}
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-col gap-6">
        <h2 className="text-h3 text-ink">Want to change anything?</h2>

        <fieldset>
          <legend className="mb-2 font-display font-semibold text-ink">
            Support level
          </legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {SUPPORT_LEVELS.map((s) => (
              <ChoiceCard
                key={s}
                name="preview-support"
                value={s}
                checked={props.supportLevel === s}
                onSelect={(v) => props.onSupport(v as SupportLevel)}
                title={s[0].toUpperCase() + s.slice(1)}
              />
            ))}
          </div>
        </fieldset>

        <ToggleRow
          checked={props.readingSupport}
          onChange={props.onReading}
          label="Use less text (reading support)"
          description="Lowers how much text is on screen. It never changes what you're learning."
          icon="✂️"
        />
        <ToggleRow
          checked={props.visualInstructions}
          onChange={props.onVisual}
          label="Show more visual steps"
          icon="🖼️"
        />

        <fieldset>
          <legend className="mb-2 font-display font-semibold text-ink">
            Daily goal
          </legend>
          <div className="flex flex-wrap gap-2">
            {DAILY_GOAL_OPTIONS.map((m) => (
              <OptionChip
                key={m}
                selected={props.dailyGoal === m}
                onToggle={() => props.onDailyGoal(m)}
              >
                {m} min
              </OptionChip>
            ))}
          </div>
        </fieldset>
      </div>

      <footer className="mt-10 flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={props.onBack} leadingIcon="←">
          Back
        </Button>
        <Button
          size="lg"
          onClick={props.onFinish}
          disabled={props.finishing}
          trailingIcon="🚀"
        >
          {props.finishing ? "Setting up…" : "Start exploring Nova"}
        </Button>
      </footer>
    </SetupContainer>
  );
}
