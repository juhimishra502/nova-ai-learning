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
import { TextField } from "@/components/ui/TextField";
import { SelectField } from "@/components/ui/SelectField";
import { Card } from "@/components/ui/Card";
import { useAppState } from "@/lib/data/AppStateProvider";
import { useSetupDraft } from "@/components/setup/SetupDraftProvider";
import {
  isValidLearnerAge,
  requiresGuardian,
  GUARDIAN_REQUIRED_MESSAGE,
} from "@/lib/data/age";
import { bandForAge } from "@/lib/data/bands";
import {
  AVATARS,
  AVATAR_EMOJI,
  DAILY_GOAL_OPTIONS,
  EXPERIENCE_LABELS,
  EXPERIENCE_LEVELS,
  INTEREST_EXAMPLES,
  MAX_CUSTOM_INTERESTS,
  MAX_INTEREST_LENGTH,
  PROJECT_FORMATS,
  PROJECT_FORMAT_LABELS,
  SUPPORT_LEVELS,
  type ExperienceLevel,
  type ProjectFormat,
  type SupportLevel,
} from "@/lib/data/constants";

const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "es", label: "Spanish" },
  { value: "fr", label: "French" },
  { value: "de", label: "German" },
  { value: "hi", label: "Hindi" },
  { value: "zh", label: "Chinese" },
  { value: "ar", label: "Arabic" },
  { value: "pt", label: "Portuguese" },
];

const SUPPORT_EXPLAIN: Record<SupportLevel, string> = {
  guided: "More step-by-step help and worked examples along the way.",
  standard: "A balance of guidance and doing things your own way.",
  challenge: "More open-ended, with help available whenever you ask.",
};

const TOTAL_STEPS = 6;

export default function LearnerSetupPage() {
  const router = useRouter();
  const { state, hydrated } = useAppState();
  const { draft, update, updateLearner, updateLearnSupport } = useSetupDraft();
  const [errors, setErrors] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState("");
  const errorRef = useRef<HTMLDivElement>(null);

  const step = Math.min(Math.max(draft.learnerStep, 0), TOTAL_STEPS - 1);
  const l = draft.learner;
  const band = useMemo(
    () => (draft.age ? bandForAge(draft.age) : "studio"),
    [draft.age],
  );
  const hasGuardian = draft.parentId !== null || state.parents.length > 0;

  if (!hydrated) {
    return (
      <div className="grid min-h-dvh place-items-center text-ink-muted">
        <span className="font-display text-lg">Loading setup…</span>
      </div>
    );
  }

  const customInterests = l.interests.filter(
    (i) => !INTEREST_EXAMPLES.includes(i as (typeof INTEREST_EXAMPLES)[number]),
  );

  function toggleInList<T>(list: T[], value: T): T[] {
    return list.includes(value)
      ? list.filter((v) => v !== value)
      : [...list, value];
  }

  function addCustomInterest() {
    const trimmed = customInput.trim();
    if (!trimmed) return;
    if (trimmed.length > MAX_INTEREST_LENGTH) return;
    if (customInterests.length >= MAX_CUSTOM_INTERESTS) return;
    if (l.interests.some((i) => i.toLowerCase() === trimmed.toLowerCase())) {
      setCustomInput("");
      return;
    }
    updateLearner({ interests: [...l.interests, trimmed] });
    setCustomInput("");
  }

  function validateStep(): string[] {
    const errs: string[] = [];
    if (step === 0) {
      if (!l.displayName.trim()) errs.push("Enter a display name.");
      if (draft.age === null || !isValidLearnerAge(draft.age)) {
        errs.push("Enter an age between 12 and 18.");
      } else if (requiresGuardian(draft.age) && !hasGuardian) {
        errs.push(GUARDIAN_REQUIRED_MESSAGE);
      }
      if (!l.schoolClass.trim()) errs.push("Enter your school class or grade.");
    }
    if (step === 1 && l.projectFormats.length === 0) {
      errs.push("Pick at least one thing you'd like to create.");
    }
    return errs;
  }

  function goNext() {
    const errs = validateStep();
    setErrors(errs);
    if (errs.length > 0) {
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    }
    if (step === TOTAL_STEPS - 1) {
      router.push("/setup/calibration");
      return;
    }
    update({ learnerStep: step + 1 });
  }

  function goBack() {
    setErrors([]);
    if (step === 0) {
      router.push("/");
      return;
    }
    update({ learnerStep: step - 1 });
  }

  const stepMeta = [
    { eyebrow: "About me", title: "Tell Nova about you" },
    { eyebrow: "What I like to create", title: "What do you want to make?" },
    { eyebrow: "My interests", title: "What are you into?" },
    { eyebrow: "My experience", title: "Have you tried this before?" },
    { eyebrow: "What helps me learn", title: "How does Nova help you best?" },
    { eyebrow: "Support & daily goal", title: "Set your pace" },
  ][step];

  return (
    <SetupContainer
      eyebrow={stepMeta.eyebrow}
      title={stepMeta.title}
      step={step + 1}
      totalSteps={TOTAL_STEPS}
      onBack={goBack}
      backLabel={step === 0 ? "Exit" : "Back"}
      onContinue={goNext}
      continueLabel={step === TOTAL_STEPS - 1 ? "Continue to Tune Nova" : "Continue"}
      banner={<ErrorSummary ref={errorRef} errors={errors} />}
    >
      {band === "discovery" && step < 5 ? (
        <p className="mb-5 flex items-center gap-2 rounded-field bg-cyan-400/10 p-3 text-ink-muted ring-1 ring-cyan-400/20">
          <span aria-hidden="true" className="text-xl">
            🦊
          </span>
          Pick whatever feels right — you can change any of this later.
        </p>
      ) : null}

      {step === 0 && (
        <div className="flex flex-col gap-5">
          <TextField
            label="Display name"
            value={l.displayName}
            onChange={(e) => updateLearner({ displayName: e.target.value })}
            placeholder="What should Nova call you?"
            autoComplete="off"
            required
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Age"
              type="number"
              inputMode="numeric"
              min={12}
              max={18}
              value={draft.age === null ? "" : String(draft.age)}
              onChange={(e) => {
                const n = e.target.value.trim();
                update({ age: n === "" ? null : Number(n) });
              }}
              hint="Ages 12–18"
              required
            />
            <TextField
              label="School class or grade"
              value={l.schoolClass}
              onChange={(e) => updateLearner({ schoolClass: e.target.value })}
              placeholder="e.g. Year 9"
              required
            />
          </div>
          <SelectField
            label="Preferred language"
            options={LANGUAGES}
            value={l.preferredLanguage}
            onChange={(e) => updateLearner({ preferredLanguage: e.target.value })}
          />
          {draft.age !== null &&
          requiresGuardian(draft.age) &&
          !hasGuardian ? (
            <Card tone="purple">
              <p className="text-ink">{GUARDIAN_REQUIRED_MESSAGE}</p>
              <button
                type="button"
                onClick={() => router.push("/setup/parent")}
                className="mt-3 font-display font-semibold text-cyan-300 underline underline-offset-4"
              >
                Set up a parent or guardian →
              </button>
            </Card>
          ) : null}

          <fieldset>
            <legend className="mb-2 font-display font-semibold text-ink">
              Choose an avatar
            </legend>
            <div className="flex flex-wrap gap-2">
              {AVATARS.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={l.avatarId === a}
                  aria-label={a}
                  onClick={() => updateLearner({ avatarId: a })}
                  className={
                    "grid h-12 w-12 place-items-center rounded-pill text-2xl ring-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-cyan-400 " +
                    (l.avatarId === a
                      ? "bg-cyan-400/20 ring-2 ring-cyan-400"
                      : "bg-surface-raised ring-border hover:bg-surface-hover")
                  }
                >
                  <span aria-hidden="true">{AVATAR_EMOJI[a]}</span>
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      {step === 1 && (
        <fieldset>
          <legend className="sr-only">Project formats</legend>
          <div className="flex flex-wrap gap-2">
            {PROJECT_FORMATS.map((f) => (
              <OptionChip
                key={f}
                selected={l.projectFormats.includes(f)}
                onToggle={() =>
                  updateLearner({
                    projectFormats: toggleInList<ProjectFormat>(
                      l.projectFormats,
                      f,
                    ),
                  })
                }
              >
                {PROJECT_FORMAT_LABELS[f]}
              </OptionChip>
            ))}
          </div>
          <p className="mt-3 text-sm text-ink-muted">Pick one or more.</p>
        </fieldset>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-5">
          <fieldset>
            <legend className="sr-only">Interests</legend>
            <div className="flex flex-wrap gap-2">
              {INTEREST_EXAMPLES.map((i) => (
                <OptionChip
                  key={i}
                  selected={l.interests.includes(i)}
                  onToggle={() =>
                    updateLearner({ interests: toggleInList(l.interests, i) })
                  }
                >
                  {i}
                </OptionChip>
              ))}
            </div>
          </fieldset>

          <div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <TextField
                  label="Add your own"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomInterest();
                    }
                  }}
                  maxLength={MAX_INTEREST_LENGTH}
                  hint={`Up to ${MAX_CUSTOM_INTERESTS} of your own, ${MAX_INTEREST_LENGTH} characters each.`}
                  placeholder="e.g. Robotics"
                  disabled={customInterests.length >= MAX_CUSTOM_INTERESTS}
                />
              </div>
              <button
                type="button"
                onClick={addCustomInterest}
                disabled={
                  !customInput.trim() ||
                  customInterests.length >= MAX_CUSTOM_INTERESTS
                }
                className="mb-[2px] inline-flex min-h-touch items-center rounded-pill bg-surface-raised px-5 font-display font-semibold text-ink ring-1 ring-border hover:bg-surface-hover disabled:opacity-50"
              >
                Add
              </button>
            </div>
            {customInterests.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {customInterests.map((i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-2 rounded-pill bg-purple-400/15 px-3 py-1 text-sm font-semibold text-purple-200 ring-1 ring-purple-400/30"
                  >
                    {i}
                    <button
                      type="button"
                      aria-label={`Remove ${i}`}
                      onClick={() =>
                        updateLearner({
                          interests: l.interests.filter((x) => x !== i),
                        })
                      }
                      className="text-purple-200/80 hover:text-white"
                    >
                      ✕
                    </button>
                  </span>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-6">
          <ExperienceGroup
            legend="How much have you used AI tools?"
            name="ai-exp"
            value={l.aiExperience}
            onSelect={(v) => updateLearner({ aiExperience: v })}
          />
          <ExperienceGroup
            legend="How much have you coded?"
            name="code-exp"
            value={l.codingExperience}
            onSelect={(v) => updateLearner({ codingExperience: v })}
          />
          <fieldset>
            <legend className="mb-2 font-display font-semibold text-ink">
              Made anything before? (optional)
            </legend>
            <div className="flex flex-wrap gap-2">
              {PROJECT_FORMATS.map((f) => (
                <OptionChip
                  key={f}
                  selected={l.priorProjectFormats.includes(f)}
                  onToggle={() =>
                    updateLearner({
                      priorProjectFormats: toggleInList<ProjectFormat>(
                        l.priorProjectFormats,
                        f,
                      ),
                    })
                  }
                >
                  {PROJECT_FORMAT_LABELS[f]}
                </OptionChip>
              ))}
            </div>
          </fieldset>
        </div>
      )}

      {step === 4 && (
        <div className="flex flex-col gap-3">
          <p className="text-ink-muted">
            These change how Nova presents things. They never make your projects
            easier or change what you&apos;re learning.
          </p>
          <ToggleRow checked={l.learnSupport.visualInstructions} onChange={(v) => updateLearnSupport({ visualInstructions: v })} label="Show me visual steps" icon="🖼️" />
          <ToggleRow checked={l.learnSupport.reducedReadingDensity} onChange={(v) => updateLearnSupport({ reducedReadingDensity: v })} label="Use less text" icon="✂️" />
          <ToggleRow checked={l.learnSupport.largerText} onChange={(v) => updateLearnSupport({ largerText: v })} label="Use larger text" icon="🔠" />
          <ToggleRow checked={l.learnSupport.reducedMotion} onChange={(v) => updateLearnSupport({ reducedMotion: v })} label="Reduce motion" icon="🌀" />
          <ToggleRow checked={l.learnSupport.highContrast} onChange={(v) => updateLearnSupport({ highContrast: v })} label="Use higher contrast" icon="🌗" />
          <ToggleRow checked={l.learnSupport.progressiveHints} onChange={(v) => updateLearnSupport({ progressiveHints: v })} label="Give progressive hints" icon="💡" />
          <ToggleRow checked={l.learnSupport.privateFeedback} onChange={(v) => updateLearnSupport({ privateFeedback: v })} label="Keep feedback private" icon="🔒" />
          <ToggleRow checked={l.learnSupport.extendedTime} onChange={(v) => updateLearnSupport({ extendedTime: v })} label="Allow extra time" icon="⏳" />
          <ToggleRow checked={l.learnSupport.textToSpeech} onChange={(v) => updateLearnSupport({ textToSpeech: v })} label="Read instructions aloud" icon="🔊" />
          <ToggleRow checked={l.learnSupport.captions} onChange={(v) => updateLearnSupport({ captions: v })} label="Show captions" icon="💬" />
        </div>
      )}

      {step === 5 && (
        <div className="flex flex-col gap-6">
          <fieldset>
            <legend className="mb-2 font-display font-semibold text-ink">
              How much support do you want to start with?
            </legend>
            <p className="mb-3 text-sm text-ink-muted">
              This isn&apos;t a ranking — it just sets your starting point, and you
              can change it anytime.
            </p>
            <div className="grid gap-3">
              {SUPPORT_LEVELS.map((s) => (
                <ChoiceCard
                  key={s}
                  name="support"
                  value={s}
                  checked={l.supportLevel === s}
                  onSelect={(v) =>
                    updateLearner({ supportLevel: v as SupportLevel })
                  }
                  title={s[0].toUpperCase() + s.slice(1)}
                  description={SUPPORT_EXPLAIN[s]}
                />
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-2 font-display font-semibold text-ink">
              Daily goal
            </legend>
            <div className="flex flex-wrap gap-2">
              {DAILY_GOAL_OPTIONS.map((m) => (
                <OptionChip
                  key={m}
                  selected={l.dailyGoalMinutes === m}
                  onToggle={() => updateLearner({ dailyGoalMinutes: m })}
                >
                  {m} min
                </OptionChip>
              ))}
            </div>
          </fieldset>
        </div>
      )}
    </SetupContainer>
  );
}

function ExperienceGroup({
  legend,
  name,
  value,
  onSelect,
}: {
  legend: string;
  name: string;
  value: ExperienceLevel;
  onSelect: (v: ExperienceLevel) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-display font-semibold text-ink">
        {legend}
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {EXPERIENCE_LEVELS.map((lvl) => (
          <ChoiceCard
            key={lvl}
            name={name}
            value={lvl}
            checked={value === lvl}
            onSelect={(v) => onSelect(v as ExperienceLevel)}
            title={EXPERIENCE_LABELS[lvl]}
          />
        ))}
      </div>
    </fieldset>
  );
}
