"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { ConceptVisualKind, LearningConcept } from "@/lib/learning-lab/concepts";

type LabStage = "predict" | "explore" | "check";

export function ConceptLearningLab({
  concept,
  onExit,
  onChooseAnother,
}: {
  concept: LearningConcept;
  onExit: () => void;
  onChooseAnother: () => void;
}) {
  const [stage, setStage] = useState<LabStage>("predict");
  const [prediction, setPrediction] = useState<number | null>(null);
  const [checkAnswer, setCheckAnswer] = useState<number | null>(null);
  const [explanationStep, setExplanationStep] = useState(0);
  const [control, setControl] = useState(() => initialControl(concept.visualKind));
  const [running, setRunning] = useState(true);

  const stageNumber = stage === "predict" ? 1 : stage === "explore" ? 2 : 3;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={concept.subject === "Maths" ? "purple" : "cyan"}>
            {concept.icon} {concept.subject}
          </Badge>
          <Badge tone="success">Visual Learning Lab</Badge>
        </div>
        <Button variant="ghost" onClick={onExit} leadingIcon="←">
          Back to creator
        </Button>
      </div>

      <ProgressBar
        value={stageNumber}
        max={3}
        label={`Part ${stageNumber} of 3 · ${stageLabel(stage)}`}
        showValue
        tone="cyan"
      />

      {stage === "predict" ? (
        <PredictionStage
          concept={concept}
          selected={prediction}
          onSelect={setPrediction}
          onContinue={() => setStage("explore")}
        />
      ) : stage === "explore" ? (
        <ExploreStage
          concept={concept}
          control={control}
          onControl={setControl}
          running={running}
          onToggleRunning={() => setRunning((current) => !current)}
          explanationStep={explanationStep}
          onPrevious={() => setExplanationStep((current) => Math.max(0, current - 1))}
          onNext={() => {
            if (explanationStep === concept.steps.length - 1) {
              setStage("check");
            } else {
              setExplanationStep((current) => current + 1);
            }
          }}
        />
      ) : (
        <CheckStage
          concept={concept}
          selected={checkAnswer}
          onSelect={setCheckAnswer}
          onRetry={() => setCheckAnswer(null)}
          onChooseAnother={onChooseAnother}
          onExploreAgain={() => {
            setCheckAnswer(null);
            setExplanationStep(0);
            setStage("explore");
          }}
        />
      )}
    </div>
  );
}

function PredictionStage({
  concept,
  selected,
  onSelect,
  onContinue,
}: {
  concept: LearningConcept;
  selected: number | null;
  onSelect: (index: number) => void;
  onContinue: () => void;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <Card tone="purple">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-purple-300">
          Predict before Nova explains
        </p>
        <h2 className="mt-2 text-h2 text-ink">What do you think?</h2>
        <p className="mt-3 text-lg text-ink-muted">{concept.prediction.question}</p>
        <AnswerChoices
          options={concept.prediction.options}
          selected={selected}
          correct={concept.prediction.answer}
          onSelect={onSelect}
          reveal={selected !== null}
        />
        {selected !== null ? (
          <div className="mt-4 rounded-field bg-space-900/65 p-4 text-ink-muted ring-1 ring-border" role="status">
            <strong className="text-ink">
              {selected === concept.prediction.answer ? "Good prediction." : "Interesting prediction—now test it."}
            </strong>{" "}
            {concept.prediction.explanation}
          </div>
        ) : null}
        <div className="mt-6">
          <Button onClick={onContinue} disabled={selected === null} trailingIcon="→">
            Run the visual
          </Button>
        </div>
      </Card>

      <Card tone="cyan" className="grid min-h-[22rem] place-items-center text-center">
        <div>
          <span aria-hidden="true" className="text-7xl">{concept.icon}</span>
          <h2 className="mt-4 text-h1 text-ink">{concept.title}</h2>
          <p className="mx-auto mt-3 max-w-lg text-lg text-ink-muted">{concept.hook}</p>
          <p className="mt-5 text-sm font-semibold text-cyan-200">
            No score. Make a prediction, change the model, then explain what happened.
          </p>
        </div>
      </Card>
    </div>
  );
}

function ExploreStage({
  concept,
  control,
  onControl,
  running,
  onToggleRunning,
  explanationStep,
  onPrevious,
  onNext,
}: {
  concept: LearningConcept;
  control: number;
  onControl: (value: number) => void;
  running: boolean;
  onToggleRunning: () => void;
  explanationStep: number;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const finalStep = explanationStep === concept.steps.length - 1;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.12fr_0.88fr]">
      <Card tone="cyan" className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-cyan-300">Change one thing</p>
            <h2 className="mt-1 text-h2 text-ink">Explore {concept.title}</h2>
          </div>
          <Button variant="secondary" size="sm" onClick={onToggleRunning}>
            {running ? "Pause motion" : "Play motion"}
          </Button>
        </div>

        <div className="mt-5">
          <ConceptVisual kind={concept.visualKind} value={control} running={running} />
        </div>

        <ConceptControl
          kind={concept.visualKind}
          label={concept.controlLabel}
          value={control}
          onChange={onControl}
        />
      </Card>

      <Card tone="purple">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-purple-300">
          Explanation {explanationStep + 1} of {concept.steps.length}
        </p>
        <div className="mt-5 flex items-start gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-pill bg-primary text-xl font-bold text-on-primary">
            {explanationStep + 1}
          </span>
          <p className="text-xl leading-relaxed text-ink">{concept.steps[explanationStep]}</p>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-5">
          <Button variant="secondary" onClick={onPrevious} disabled={explanationStep === 0} leadingIcon="←">
            Previous step
          </Button>
          <Button onClick={onNext} trailingIcon={finalStep ? "🧠" : "→"}>
            {finalStep ? "Try the challenge" : "Next step"}
          </Button>
        </div>
        <p className="mt-5 rounded-field bg-cyan-400/10 p-3 text-sm text-cyan-100 ring-1 ring-cyan-400/20">
          What changes? What stays the same? Say your reason before moving on.
        </p>
      </Card>
    </div>
  );
}

function CheckStage({
  concept,
  selected,
  onSelect,
  onRetry,
  onChooseAnother,
  onExploreAgain,
}: {
  concept: LearningConcept;
  selected: number | null;
  onSelect: (index: number) => void;
  onRetry: () => void;
  onChooseAnother: () => void;
  onExploreAgain: () => void;
}) {
  const correct = selected === concept.check.answer;
  return (
    <Card tone="purple" className="mx-auto max-w-4xl">
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-purple-300">Retrieve it from memory</p>
      <h2 className="mt-2 text-h2 text-ink">Show what you understood</h2>
      <p className="mt-3 text-xl text-ink-muted">{concept.check.question}</p>
      <AnswerChoices
        options={concept.check.options}
        selected={selected}
        correct={concept.check.answer}
        onSelect={onSelect}
        reveal={selected !== null}
      />

      {selected !== null ? (
        <div className={`mt-5 rounded-field p-4 ring-1 ${correct ? "bg-success/12 text-success ring-success/30" : "bg-warning/12 text-ink ring-warning/30"}`} role="status">
          <p className="font-display text-lg font-semibold">{correct ? "Your model works." : "Not yet—change your model and try again."}</p>
          <p className="mt-1 text-ink-muted">{concept.check.explanation}</p>
        </div>
      ) : null}

      <div className="mt-7 flex flex-wrap gap-3 border-t border-border/70 pt-5">
        {selected !== null && !correct ? (
          <Button onClick={onRetry}>Try again</Button>
        ) : null}
        <Button variant="secondary" onClick={onExploreAgain}>Explore the animation again</Button>
        <Button variant={correct ? "primary" : "ghost"} onClick={onChooseAnother}>
          Choose another concept
        </Button>
      </div>
    </Card>
  );
}

function AnswerChoices({
  options,
  selected,
  correct,
  onSelect,
  reveal,
}: {
  options: string[];
  selected: number | null;
  correct: number;
  onSelect: (index: number) => void;
  reveal: boolean;
}) {
  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-3" role="group" aria-label="Answer choices">
      {options.map((option, index) => {
        const selectedStyle = selected === index ? "ring-2 ring-focus" : "ring-1 ring-border";
        const revealStyle = reveal && index === correct ? "bg-success/15 text-success" : "bg-space-900/65 text-ink";
        return (
          <button
            key={option}
            type="button"
            aria-pressed={selected === index}
            onClick={() => onSelect(index)}
            className={`min-h-touch rounded-field px-4 py-3 text-left font-display font-semibold transition hover:bg-surface-hover ${selectedStyle} ${revealStyle}`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}

function ConceptControl({
  kind,
  label,
  value,
  onChange,
}: {
  kind: ConceptVisualKind;
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  if (kind === "circuit") {
    return (
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-field bg-space-900/60 p-4 ring-1 ring-border">
        <div>
          <p className="font-display font-semibold text-ink">{label}</p>
          <p className="text-sm text-ink-muted">Current path: {value ? "closed" : "open"}</p>
        </div>
        <Button onClick={() => onChange(value ? 0 : 1)}>
          {value ? "Open switch" : "Close switch"}
        </Button>
      </div>
    );
  }

  const limits = controlLimits(kind);
  return (
    <label className="mt-5 block rounded-field bg-space-900/60 p-4 ring-1 ring-border">
      <span className="flex items-center justify-between gap-3 font-display font-semibold text-ink">
        <span>{label}</span>
        <span className="text-cyan-300">{formatControlValue(kind, value)}</span>
      </span>
      <input
        className="mt-4 w-full accent-cyan-400"
        type="range"
        min={limits.min}
        max={limits.max}
        step={limits.step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function ConceptVisual({ kind, value, running }: { kind: ConceptVisualKind; value: number; running: boolean }) {
  const playState = running ? "running" : "paused";

  if (kind === "fraction") {
    const degrees = (value / 8) * 360;
    return (
      <div className="grid min-h-[20rem] place-items-center rounded-card bg-[#171536] p-6" role="img" aria-label={`${value} of 8 equal slices highlighted`}>
        <div className="text-center">
          <div className="mx-auto h-48 w-48 rounded-full border-[10px] border-[#f0b655] shadow-[0_0_45px_rgba(255,183,77,.22)]" style={{ background: `conic-gradient(#ff5ca8 0deg ${degrees}deg, #f8d58a ${degrees}deg 360deg)` }} />
          <p className="mt-5 font-display text-3xl text-ink"><span className="text-primary">{value}</span> / 8</p>
          <p className="mt-1 text-sm text-ink-muted">highlighted parts / total equal parts</p>
        </div>
      </div>
    );
  }

  if (kind === "balance") {
    const rotation = Math.max(-10, Math.min(10, (4 - value) * 3));
    return (
      <div className="relative grid min-h-[20rem] place-items-center overflow-hidden rounded-card bg-[#111b36] p-6" role="img" aria-label={`Balance model showing x as ${value}, plus 3, compared with 7`}>
        <div className="w-full max-w-xl">
          <div className="mx-auto h-36 w-3 rounded-pill bg-purple-300" />
          <div className="relative -mt-24 h-3 w-full rounded-pill bg-cyan-200 transition-transform duration-500" style={{ transform: `rotate(${rotation}deg)` }}>
            <div className="absolute -left-2 top-4 rounded-field bg-surface-raised px-5 py-4 text-xl font-bold text-ink ring-1 ring-border">x ({value}) + 3</div>
            <div className="absolute -right-2 top-4 rounded-field bg-surface-raised px-7 py-4 text-xl font-bold text-ink ring-1 ring-border">7</div>
          </div>
          <p className="mt-32 text-center font-display text-2xl text-cyan-200">x + 3 = 7</p>
          <p className="mt-1 text-center text-sm text-ink-muted">The scale is level when x = 4.</p>
        </div>
      </div>
    );
  }

  if (kind === "triangle") {
    const hypotenuse = Math.sqrt(value * value + 16).toFixed(1);
    return (
      <div className="grid min-h-[20rem] place-items-center rounded-card bg-[#141632] p-6" role="img" aria-label={`Right triangle with sides ${value}, 4, and hypotenuse ${hypotenuse}`}>
        <div className="text-center">
          <div className="relative mx-auto h-44 w-56 border-b-[12px] border-l-[12px] border-cyan-300">
            <div className="absolute bottom-[67px] left-[-11px] h-3 w-[17rem] origin-left -rotate-[38deg] rounded-pill bg-primary shadow-[0_0_20px_rgba(255,92,168,.35)]" />
            <span className="absolute -left-11 top-16 font-bold text-cyan-200">a={value}</span>
            <span className="absolute -bottom-9 left-24 font-bold text-cyan-200">b=4</span>
            <span className="absolute right-12 top-8 font-bold text-primary">c≈{hypotenuse}</span>
          </div>
          <p className="mt-12 font-display text-2xl text-ink">{value}² + 4² = {hypotenuse}²</p>
        </div>
      </div>
    );
  }

  if (kind === "leaf") {
    const bubbles = Math.max(2, Math.round(value / 15));
    return (
      <div className="relative min-h-[20rem] overflow-hidden rounded-card bg-gradient-to-b from-[#173b4a] to-[#0a2421] p-6" role="img" aria-label={`Photosynthesis model at ${value} percent light intensity`}>
        <div className="absolute right-8 top-7 grid h-24 w-24 place-items-center rounded-full bg-yellow-300 text-5xl shadow-[0_0_48px_rgba(253,224,71,.65)]">☀️</div>
        <div className="absolute bottom-14 left-1/2 h-44 w-64 -translate-x-1/2 rotate-[-8deg] rounded-[80%_15%_80%_15%] bg-gradient-to-br from-green-300 to-green-700 shadow-[0_0_38px_rgba(74,222,128,.28)]">
          <div className="absolute left-1/2 top-3 h-36 w-1 -rotate-[36deg] bg-green-950/55" />
        </div>
        {Array.from({ length: bubbles }).map((_, index) => (
          <span key={index} aria-hidden="true" className="nova-lab-flow absolute h-4 w-4 rounded-full bg-cyan-200 shadow-[0_0_14px_#67e8f9]" style={{ left: `${32 + index * 7}%`, bottom: `${25 + (index % 3) * 12}%`, animationDelay: `${index * 0.2}s`, animationPlayState: playState }} />
        ))}
        <span className="absolute bottom-5 left-5 rounded-pill bg-space-950/70 px-3 py-1 text-sm font-bold text-cyan-100">CO₂ + H₂O enter</span>
        <span className="absolute bottom-5 right-5 rounded-pill bg-space-950/70 px-3 py-1 text-sm font-bold text-green-200">glucose + O₂</span>
      </div>
    );
  }

  if (kind === "orbit") {
    const planetSize = 76 + value * 6;
    const duration = Math.max(2.8, 8 - value * 0.38);
    return (
      <div className="relative min-h-[20rem] overflow-hidden rounded-card bg-[#070b24] nova-starfield" role="img" aria-label={`Orbit model with planet mass set to ${value}`}>
        <div className="absolute left-1/2 top-1/2 rounded-full bg-gradient-to-br from-purple-300 via-purple-600 to-[#21194b] shadow-[0_0_50px_rgba(168,85,247,.5)]" style={{ width: planetSize, height: planetSize, transform: "translate(-50%, -50%)" }} />
        <div className="nova-lab-orbit absolute left-1/2 top-1/2 h-56 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full border border-cyan-300/35" style={{ animationDuration: `${duration}s`, animationPlayState: playState }}>
          <span className="absolute -top-3 left-1/2 h-6 w-6 -translate-x-1/2 rounded-full bg-cyan-200 shadow-[0_0_22px_#67e8f9]" />
        </div>
        <p className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-pill bg-space-950/75 px-4 py-2 font-display text-cyan-100">Mass: {value}× · pull: {value <= 3 ? "gentle" : value <= 7 ? "strong" : "very strong"}</p>
      </div>
    );
  }

  const closed = value === 1;
  return (
    <div className="relative min-h-[20rem] overflow-hidden rounded-card bg-[#11182c] p-8" role="img" aria-label={`Electric circuit with switch ${closed ? "closed and lamp on" : "open and lamp off"}`}>
      <div className={`absolute left-[15%] right-[15%] top-[22%] bottom-[22%] rounded-[2rem] border-[8px] ${closed ? "border-cyan-300" : "border-slate-500"}`} />
      <div className="absolute bottom-[13%] left-[20%] rounded-field bg-purple-500 px-4 py-5 font-bold text-white ring-4 ring-purple-200">+ &nbsp; BATTERY &nbsp; −</div>
      <div className={`absolute right-[18%] top-[13%] grid h-24 w-24 place-items-center rounded-full text-5xl transition ${closed ? "bg-yellow-200 shadow-[0_0_60px_rgba(253,224,71,.75)]" : "bg-slate-700 grayscale"}`}>💡</div>
      <div className="absolute left-[17%] top-[14%] rounded-field bg-space-950 p-3 ring-1 ring-border">
        <span className={`block h-2 w-24 origin-left rounded-pill bg-primary transition-transform ${closed ? "rotate-0" : "-rotate-[28deg]"}`} />
        <span className="mt-3 block text-sm font-bold text-ink">Switch: {closed ? "closed" : "open"}</span>
      </div>
      {closed && running ? <span aria-hidden="true" className="nova-lab-circuit-dot absolute left-[15%] top-[20%] h-4 w-4 rounded-full bg-white shadow-[0_0_18px_#fff]" /> : null}
    </div>
  );
}

function initialControl(kind: ConceptVisualKind): number {
  if (kind === "fraction" || kind === "balance") return 4;
  if (kind === "triangle") return 3;
  if (kind === "leaf") return 70;
  if (kind === "orbit") return 5;
  return 0;
}

function controlLimits(kind: ConceptVisualKind): { min: number; max: number; step: number } {
  if (kind === "fraction") return { min: 1, max: 8, step: 1 };
  if (kind === "balance") return { min: 1, max: 7, step: 1 };
  if (kind === "triangle") return { min: 2, max: 8, step: 1 };
  if (kind === "leaf") return { min: 10, max: 100, step: 10 };
  return { min: 1, max: 10, step: 1 };
}

function formatControlValue(kind: ConceptVisualKind, value: number): string {
  if (kind === "fraction") return `${value}/8`;
  if (kind === "balance") return `x = ${value}`;
  if (kind === "triangle") return `${value} units`;
  if (kind === "leaf") return `${value}%`;
  return `${value}×`;
}

function stageLabel(stage: LabStage): string {
  if (stage === "predict") return "Predict";
  if (stage === "explore") return "Explore and explain";
  return "Retrieve and apply";
}
