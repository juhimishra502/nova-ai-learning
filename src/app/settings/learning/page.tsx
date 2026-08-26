"use client";

import { useState } from "react";
import Link from "next/link";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { OptionChip, ToggleRow } from "@/components/setup/controls";
import { SelectField } from "@/components/ui/SelectField";
import { useAppState } from "@/lib/data/AppStateProvider";
import { SUPPORT_LEVELS } from "@/lib/data/constants";
import { INTEREST_SKINS, ALL_CONCEPTS, type ConceptId } from "@/lib/curriculum";
import type { LearnerProfile } from "@/lib/data/types";

const SESSION_LENGTHS = [15, 30, 45];
const INTEREST_OPTIONS = INTEREST_SKINS.filter((s) => s !== "neutral");

export default function LearningSettingsPage() {
  const app = useAppState();
  const { state, hydrated } = useAppState();
  const [note, setNote] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <PageContainer>
        <div role="status" className="py-24 text-center text-ink-muted">Loading settings…</div>
      </PageContainer>
    );
  }
  const learner = state.learners.find((l) => l.id === state.activeLearnerId) ?? null;
  if (!learner) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <h1 className="text-h1 text-ink">Choose a learner</h1>
          <ButtonLink href="/" className="mt-4">Go to start</ButtonLink>
        </Card>
      </PageContainer>
    );
  }

  const goal = state.learnerGoals.find((g) => g.learnerId === learner.id) ?? null;
  const flash = (m: string) => {
    setNote(m);
    window.setTimeout(() => setNote(null), 3000);
  };
  const patch = (p: Partial<LearnerProfile>, msg = "Setting saved.") => {
    app.updateLearner(learner.id, p);
    flash(msg);
  };

  function toggleInterest(interest: string) {
    const has = learner!.interests.includes(interest);
    patch({ interests: has ? learner!.interests.filter((i) => i !== interest) : [...learner!.interests, interest] });
  }

  return (
    <PageContainer width="narrow">
      <PageHeader eyebrow="Learning settings" title="How Nova presents learning to you" />

      <Card tone="cyan" className="mb-6">
        <p className="text-ink">
          These settings change how Nova <strong>presents</strong> learning. They do not measure your ability.
          You can change or reset them any time.
        </p>
      </Card>

      {note ? (
        <p role="status" className="mb-4 rounded-field bg-success/12 p-3 font-semibold text-success ring-1 ring-success/30">{note}</p>
      ) : null}

      {/* Interests */}
      <section className="mb-6">
        <h2 className="mb-2 text-h2 text-ink">Interests</h2>
        <p className="mb-2 text-sm text-ink-muted">These change the setting and examples in missions — never what you learn.</p>
        <div className="flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((i) => (
            <OptionChip key={i} selected={learner.interests.includes(i)} onToggle={() => toggleInterest(i)}>
              {i.replace(/-/g, " ")}
            </OptionChip>
          ))}
        </div>
      </section>

      {/* Learning goal */}
      <section className="mb-6">
        <h2 className="mb-2 text-h2 text-ink">Personal learning goal</h2>
        <SelectField
          label="Focus on a concept (optional)"
          value={goal?.conceptId ?? ""}
          options={[{ value: "", label: "No specific goal" }, ...ALL_CONCEPTS.map((c) => ({ value: c.id, label: c.title }))]}
          onChange={(e) => {
            const v = e.target.value;
            app.setLearnerGoal({ learnerId: learner.id, conceptId: v ? (v as ConceptId) : null, label: v || "No goal", updatedAt: new Date().toISOString() });
            flash("Goal updated. It affects your recommendations.");
          }}
        />
      </section>

      {/* Support level */}
      <section className="mb-6">
        <h2 className="mb-2 text-h2 text-ink">Support level</h2>
        <div className="flex flex-wrap gap-2">
          {SUPPORT_LEVELS.map((lvl) => (
            <OptionChip key={lvl} selected={learner.defaultSupportLevel === lvl} onToggle={() => patch({ defaultSupportLevel: lvl })}>
              {lvl[0].toUpperCase() + lvl.slice(1)}
            </OptionChip>
          ))}
        </div>
        <p className="mt-1 text-xs text-ink-faint">Reversible any time; changing it never erases your work.</p>
      </section>

      {/* Session length */}
      <section className="mb-6">
        <h2 className="mb-2 text-h2 text-ink">Session length</h2>
        <div className="flex flex-wrap gap-2">
          {SESSION_LENGTHS.map((m) => (
            <OptionChip
              key={m}
              selected={learner.preferences.dailyGoalMinutes === m}
              onToggle={() => patch({ preferences: { ...learner.preferences, dailyGoalMinutes: m } })}
            >
              About {m} minutes
            </OptionChip>
          ))}
        </div>
      </section>

      {/* Presentation toggles */}
      <section className="mb-6">
        <h2 className="mb-2 text-h2 text-ink">Presentation</h2>
        <div className="flex flex-col gap-2">
          <ToggleRow
            label="Lower visual density"
            description="More space and shorter text blocks."
            checked={learner.accessibility.reducedReadingDensity}
            onChange={(v) => patch({ accessibility: { ...learner.accessibility, reducedReadingDensity: v } })}
          />
          <ToggleRow
            label="Vocabulary help"
            description="Show optional definitions for new terms."
            checked={learner.preferences.readingSupport}
            onChange={(v) => patch({ preferences: { ...learner.preferences, readingSupport: v } })}
          />
          <ToggleRow
            label="Visual step-by-step instructions"
            description="Prefer visual guidance over long text."
            checked={learner.accessibility.visualInstructions}
            onChange={(v) => patch({ accessibility: { ...learner.accessibility, visualInstructions: v } })}
          />
          <ToggleRow
            label="Reduced motion"
            description="Minimize animations."
            checked={learner.accessibility.reducedMotion}
            onChange={(v) => patch({ accessibility: { ...learner.accessibility, reducedMotion: v } })}
          />
        </div>
      </section>

      {/* Resets + export */}
      <section className="mb-6">
        <h2 className="mb-2 text-h2 text-ink">Reset & export</h2>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() =>
              patch(
                {
                  interests: [],
                  accessibility: { ...learner.accessibility, reducedReadingDensity: false, visualInstructions: false },
                  preferences: { ...learner.preferences, readingSupport: false },
                },
                "Presentation settings reset.",
              )
            }
          >
            Reset presentation settings
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              app.setLearnerGoal({ learnerId: learner.id, conceptId: null, label: "No goal", updatedAt: new Date().toISOString() });
              flash("Recommendation goal reset.");
            }}
          >
            Reset recommendations
          </Button>
        </div>
        <p className="mt-3 text-sm text-ink-muted">
          Learning evidence can only be reset in{" "}
          <Link href="/parent" className="text-cyan-300 underline">Parent Mode</Link> (it requires confirmation). A parent
          can also export settings and evidence there.
        </p>
      </section>
    </PageContainer>
  );
}
