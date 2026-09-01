"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SetupContainer } from "@/components/setup/SetupContainer";
import { ErrorSummary } from "@/components/setup/controls";
import { WorldExperience } from "@/components/worlds/WorldExperience";
import { useWorld } from "@/components/worlds/WorldProvider";
import { useAppState } from "@/lib/data/AppStateProvider";
import { useSetupDraft } from "@/components/setup/SetupDraftProvider";
import { requiresGuardian } from "@/lib/data/age";
import { clampAge } from "@/lib/data/bands";
import { createLearnerProfile } from "@/lib/data/factories";
import { buildLearnerInputFromDraft } from "@/lib/data/setupDraft";
import { WORLD_BUILDER_SEED_KEY } from "@/lib/world-builder/model";

/**
 * The old calibration asked learners to complete eight writing-heavy screens
 * and then review a settings preview. This is intentionally one short prompt:
 * enough context to give the first session a purpose without testing the child.
 */
export default function CalibrationPage() {
  const router = useRouter();
  const {
    state,
    hydrated,
    createLearner,
    linkLearnerToParent,
    selectActiveLearner,
  } = useAppState();
  const { draft, update, updateCalibration, clear } = useSetupDraft();
  const { worldId, world } = useWorld();
  const [errors, setErrors] = useState<string[]>([]);
  const [finishing, setFinishing] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const finishingRef = useRef(false);

  if (!hydrated) {
    return (
      <div className="grid min-h-dvh place-items-center text-ink-muted">
        <span className="font-display text-lg">Loading your world…</span>
      </div>
    );
  }

  function enterNova() {
    const problem = draft.calibration.problem.trim();
    if (!problem) {
      setErrors(["Add one short idea to enter Nova. There are no wrong answers."]);
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    }
    if (finishingRef.current) return;

    finishingRef.current = true;
    setFinishing(true);
    setErrors([]);

    const age = clampAge(draft.age ?? 18);
    let parentId = draft.parentId;
    if (!parentId && requiresGuardian(age) && state.parents.length > 0) {
      parentId = state.parents[0].id;
    }

    let learnerId = draft.createdLearnerId;
    if (!learnerId) {
      const learner = createLearnerProfile({
        ...buildLearnerInputFromDraft(draft, age, parentId),
        themeId: worldId,
      });
      learnerId = learner.id;
      createLearner(learner);
      if (parentId) linkLearnerToParent(learner.id, parentId);
      update({ createdLearnerId: learner.id });
    }

    selectActiveLearner(learnerId);
    try {
      window.localStorage.setItem(WORLD_BUILDER_SEED_KEY, problem);
    } catch {
      // The builder can still start with an empty prompt if storage is blocked.
    }
    clear();
    router.push("/create/world-builder");
  }

  return (
    <SetupContainer
      eyebrow="One last thing"
      title="What should we build first?"
      subtitle="Write one small problem or idea. You can start Nova immediately after this."
      aside={<WorldExperience variant="hero" />}
      onBack={() => router.push("/setup/learner")}
      onContinue={enterNova}
      continueLabel={finishing ? "Opening builder…" : "Start building"}
      continueDisabled={finishing}
      banner={<ErrorSummary ref={errorRef} errors={errors} />}
    >
      <div className="flex flex-col gap-5">
        <label className="flex flex-col gap-2">
          <span className="font-display text-lg font-semibold text-ink">
            My first idea
          </span>
          <textarea
            autoFocus
            value={draft.calibration.problem}
            onChange={(event) =>
              updateCalibration({ problem: event.target.value })
            }
            placeholder="For example: Help students find lost things."
            rows={3}
            className="min-h-28 w-full rounded-field bg-space-900/75 p-4 text-base text-ink ring-1 ring-border placeholder:text-ink-faint focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          />
        </label>

        <div className="rounded-card border border-border/80 bg-surface/75 p-4 shadow-card backdrop-blur">
          <p className="font-display font-semibold text-ink">
            Your world: <span aria-hidden="true">{world.emoji}</span> {world.name}
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Use “Change world” in the 3D scene. Your choice will style Nova’s
            backgrounds, colors, and characters throughout the app.
          </p>
        </div>
      </div>
    </SetupContainer>
  );
}
