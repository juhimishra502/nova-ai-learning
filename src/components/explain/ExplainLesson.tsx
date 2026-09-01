"use client";

/**
 * ExplainLesson — teaches one concept through a predict → explore → check flow
 * with an interactive self-contained visual. Mirrors the pedagogy of the
 * existing learning lab (predict first, explain with a manipulable visual, then
 * retrieve) but is self-contained and reuses the shared UI primitives. No app
 * state is written — the lesson is a pure, side-effect-free experience.
 */
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { usePrefersReducedMotion } from "@/lib/worlds/useReducedMotion";
import { boardsLabel, classLabel } from "@/lib/explain/grades";
import type { ExplainConcept, Quiz } from "@/lib/explain/types";
import { ExplainVisual } from "./ExplainVisual";

type Stage = "predict" | "explore" | "check";

function formatValue(format: string | undefined, value: number): string {
  return format ? format.replace("{v}", String(value)) : String(value);
}

function QuizBlock({
  quiz,
  selected,
  onSelect,
}: {
  quiz: Quiz;
  selected: number | null;
  onSelect: (index: number) => void;
}) {
  const answered = selected !== null;
  return (
    <div>
      <p className="font-display text-lg text-ink">{quiz.question}</p>
      <div className="mt-4 grid gap-3">
        {quiz.options.map((option, index) => {
          const isChosen = selected === index;
          const isCorrect = index === quiz.answer;
          const state = !answered
            ? "idle"
            : isCorrect
              ? "correct"
              : isChosen
                ? "wrong"
                : "muted";
          return (
            <button
              key={option}
              type="button"
              onClick={() => onSelect(index)}
              aria-pressed={isChosen}
              className={[
                "min-h-touch rounded-field px-5 py-3 text-left font-semibold ring-1 transition",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                state === "idle" && "bg-surface-raised text-ink ring-border hover:ring-border-strong",
                state === "correct" && "bg-success/15 text-ink ring-success",
                state === "wrong" && "bg-danger/15 text-ink ring-danger",
                state === "muted" && "bg-surface/60 text-ink-muted ring-border",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              <span aria-hidden className="mr-2">
                {answered && isCorrect ? "✓" : answered && isChosen ? "✕" : "○"}
              </span>
              {option}
            </button>
          );
        })}
      </div>
      {answered ? (
        <p
          role="status"
          className="mt-4 rounded-field bg-space-900/60 p-4 text-sm text-ink-muted ring-1 ring-border"
        >
          {selected === quiz.answer ? "Correct — " : "Not quite. "}
          {quiz.explanation}
        </p>
      ) : null}
    </div>
  );
}

export function ExplainLesson({
  concept,
  onExit,
}: {
  concept: ExplainConcept;
  onExit?: () => void;
}) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [manualPause, setManualPause] = useState(false);
  const running = !prefersReducedMotion && !manualPause;

  const [stage, setStage] = useState<Stage>("predict");
  const [predictionChoice, setPredictionChoice] = useState<number | null>(null);
  const [checkChoice, setCheckChoice] = useState<number | null>(null);
  const [value, setValue] = useState(concept.control.initial);

  const stageIndex = useMemo(
    () => ({ predict: 1, explore: 2, check: 3 })[stage],
    [stage],
  );

  const control = concept.control;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span aria-hidden className="text-3xl">
            {concept.icon}
          </span>
          <div>
            <h2 className="font-display text-h3 text-ink">{concept.title}</h2>
            <p className="text-sm text-ink-muted">{concept.summary}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="cyan">{concept.subject}</Badge>
          <Badge tone="purple">{classLabel(concept.classMin, concept.classMax)}</Badge>
          <Badge tone="neutral">{boardsLabel(concept.boards)}</Badge>
        </div>
      </div>

      <div className="mt-4">
        <ProgressBar
          value={(stageIndex / 3) * 100}
          label={`Step ${stageIndex} of 3 · ${stage === "predict" ? "Predict" : stage === "explore" ? "Explore & explain" : "Check"}`}
        />
      </div>

      {/* ---------------------------------------------------------- PREDICT */}
      {stage === "predict" ? (
        <div className="mt-6">
          <p className="rounded-field bg-space-900/50 p-4 text-ink ring-1 ring-border">
            {concept.hook}
          </p>
          <div className="mt-5">
            <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-cyan-300">
              First, predict
            </p>
            <QuizBlock
              quiz={concept.prediction}
              selected={predictionChoice}
              onSelect={setPredictionChoice}
            />
          </div>
          <div className="mt-6 flex justify-end">
            <Button
              onClick={() => setStage("explore")}
              disabled={predictionChoice === null}
              trailingIcon="→"
            >
              See it in action
            </Button>
          </div>
        </div>
      ) : null}

      {/* ---------------------------------------------------------- EXPLORE */}
      {stage === "explore" ? (
        <div className="mt-6">
          <ExplainVisual concept={concept} value={value} running={running} />

          {/* Interactive control */}
          {control.toggle ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-field bg-space-900/60 p-4 ring-1 ring-border">
              <span className="font-display font-semibold text-ink">{control.label}</span>
              <Button variant="secondary" onClick={() => setValue(value >= 1 ? 0 : 1)}>
                {value >= 1 ? "Open switch" : "Close switch"}
              </Button>
            </div>
          ) : (
            <label className="mt-5 block rounded-field bg-space-900/60 p-4 ring-1 ring-border">
              <span className="flex items-center justify-between gap-3 font-display font-semibold text-ink">
                <span>{control.label}</span>
                <span className="text-cyan-300">{formatValue(control.format, value)}</span>
              </span>
              <input
                className="mt-4 w-full accent-cyan-400"
                type="range"
                min={control.min}
                max={control.max}
                step={control.step}
                value={value}
                aria-label={control.label}
                onChange={(event) => setValue(Number(event.target.value))}
              />
            </label>
          )}

          {/* The three explanation steps */}
          <ol className="mt-5 grid gap-3">
            {concept.steps.map((step, index) => (
              <li key={step} className="flex gap-3 rounded-field bg-surface/60 p-3 ring-1 ring-border">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-primary/20 font-bold text-primary">
                  {index + 1}
                </span>
                <span className="text-ink">{step}</span>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setManualPause((paused) => !paused)}
              aria-pressed={manualPause}
            >
              {running ? "⏸ Pause animation" : "▶ Play animation"}
            </Button>
            <div className="flex gap-3">
              <Button variant="secondary" leadingIcon="←" onClick={() => setStage("predict")}>
                Back
              </Button>
              <Button onClick={() => setStage("check")} trailingIcon="→">
                Quiz me
              </Button>
            </div>
          </div>
          {prefersReducedMotion ? (
            <p className="mt-3 text-xs text-ink-faint">
              Reduced-motion is on, so animations are paused. The diagram still
              responds to the control.
            </p>
          ) : null}
        </div>
      ) : null}

      {/* ------------------------------------------------------------ CHECK */}
      {stage === "check" ? (
        <div className="mt-6">
          <p className="mb-3 text-sm font-semibold uppercase tracking-wide text-cyan-300">
            Now check your understanding
          </p>
          <QuizBlock quiz={concept.check} selected={checkChoice} onSelect={setCheckChoice} />

          {checkChoice !== null ? (
            <div className="mt-6 rounded-card bg-gradient-to-r from-cyan-400/15 to-purple-400/15 p-5 ring-1 ring-cyan-300/40">
              <p className="font-display text-lg text-ink">
                {checkChoice === concept.check.answer
                  ? "🎉 Lesson complete — you explored, explained and checked it."
                  : "Good effort — review the steps above and try again any time."}
              </p>
              <p className="mt-1 text-sm text-ink-muted">{concept.whyItMatters}</p>
            </div>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <Button variant="secondary" leadingIcon="←" onClick={() => setStage("explore")}>
              Back to the visual
            </Button>
            {onExit ? (
              <Button variant="primary" onClick={onExit} trailingIcon="🔎">
                Explain another concept
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
    </Card>
  );
}
