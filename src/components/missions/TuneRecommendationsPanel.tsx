"use client";

import { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { OptionChip, ChoiceCard } from "@/components/setup/controls";
import { useAppState } from "@/lib/data/AppStateProvider";
import {
  DAILY_GOAL_OPTIONS,
  INTEREST_EXAMPLES,
  LEARNING_DOMAINS,
  PROJECT_FORMATS,
  PROJECT_FORMAT_LABELS,
  SUPPORT_LEVELS,
  type LearningDomain,
  type ProjectFormat,
  type SupportLevel,
} from "@/lib/data/constants";
import type { LearnerProfile } from "@/lib/data/types";

/**
 * "Tune my recommendations" — lets the learner change preferred formats,
 * interests, default support level, and daily goal. Saves through the AppState
 * reducer (no re-onboarding). Does NOT expose accessibility settings or private
 * learning evidence. Changes take effect immediately (state re-render).
 */
/**
 * Rendered only while open (mounted fresh each time), so the controls seed
 * from the learner via useState initializers — no syncing effect needed.
 */
export function TuneRecommendationsPanel({
  learner,
  onClose,
  onSaved,
}: {
  learner: LearnerProfile;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { updateLearner } = useAppState();
  const [formats, setFormats] = useState<ProjectFormat[]>(
    learner.preferredProjectFormats,
  );
  const [interests, setInterests] = useState<string[]>(learner.interests);
  const [support, setSupport] = useState<SupportLevel>(
    learner.defaultSupportLevel,
  );
  const [goal, setGoal] = useState<number>(
    learner.preferences.dailyGoalMinutes,
  );

  const customInterests = interests.filter(
    (i) => !INTEREST_EXAMPLES.includes(i as (typeof INTEREST_EXAMPLES)[number]),
  );

  function toggle<T>(list: T[], v: T): T[] {
    return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
  }

  function save() {
    const selected = LEARNING_DOMAINS.reduce(
      (acc, d) => {
        acc[d] = support;
        return acc;
      },
      {} as Partial<Record<LearningDomain, SupportLevel>>,
    );
    updateLearner(learner.id, {
      preferredProjectFormats: formats,
      interests,
      defaultSupportLevel: support,
      selectedSupportLevels: selected,
      preferences: { ...learner.preferences, dailyGoalMinutes: goal },
    });
    onSaved();
    onClose();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Tune my recommendations"
      description="Change what Nova suggests. Your accessibility settings stay private and aren't shown here."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save} leadingIcon="✓">
            Save changes
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <section>
          <h3 className="mb-2 font-display font-semibold text-ink">
            Project types I like
          </h3>
          <div className="flex flex-wrap gap-2">
            {PROJECT_FORMATS.map((f) => (
              <OptionChip
                key={f}
                selected={formats.includes(f)}
                onToggle={() => setFormats((cur) => toggle(cur, f))}
              >
                {PROJECT_FORMAT_LABELS[f]}
              </OptionChip>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-2 font-display font-semibold text-ink">
            My interests
          </h3>
          <div className="flex flex-wrap gap-2">
            {INTEREST_EXAMPLES.map((i) => (
              <OptionChip
                key={i}
                selected={interests.includes(i)}
                onToggle={() => setInterests((cur) => toggle(cur, i))}
              >
                {i}
              </OptionChip>
            ))}
          </div>
          {customInterests.length > 0 ? (
            <p className="mt-2 text-sm text-ink-muted">
              Also keeping: {customInterests.join(", ")}
            </p>
          ) : null}
        </section>

        <section>
          <h3 className="mb-2 font-display font-semibold text-ink">
            Default support level
          </h3>
          <div className="grid gap-2 sm:grid-cols-3">
            {SUPPORT_LEVELS.map((s) => (
              <ChoiceCard
                key={s}
                name="tune-support"
                value={s}
                checked={support === s}
                onSelect={(v) => setSupport(v as SupportLevel)}
                title={s[0].toUpperCase() + s.slice(1)}
              />
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-2 font-display font-semibold text-ink">
            Daily goal
          </h3>
          <div className="flex flex-wrap gap-2">
            {DAILY_GOAL_OPTIONS.map((m) => (
              <OptionChip
                key={m}
                selected={goal === m}
                onToggle={() => setGoal(m)}
              >
                {m} min
              </OptionChip>
            ))}
          </div>
        </section>
      </div>
    </Modal>
  );
}
