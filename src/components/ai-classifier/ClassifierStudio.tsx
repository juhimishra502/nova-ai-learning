"use client";

import { useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { useAppState } from "@/lib/data/AppStateProvider";
import { newId, nowIso } from "@/lib/data/util";
import {
  CLASSIFIER_CHALLENGES,
  canTrainClassifier,
  classifyText,
  getClassifierChallenge,
  topFeatures,
  type ClassifierLabel,
  type ClassifierTestResult,
  type TrainingExample,
} from "@/lib/ai-classifier/model";

type Stage = "problem" | "examples" | "train" | "test" | "improve" | "save";

const STAGES: Array<{ id: Stage; label: string }> = [
  { id: "problem", label: "Choose" },
  { id: "examples", label: "Teach" },
  { id: "train", label: "Train" },
  { id: "test", label: "Test" },
  { id: "improve", label: "Improve" },
  { id: "save", label: "Save" },
];

export function ClassifierStudio() {
  const { state, hydrated, saveArtifact } = useAppState();
  const learner = state.learners.find((item) => item.id === state.activeLearnerId) ?? null;
  const sessionId = useRef(newId("classifier_session"));
  const [stage, setStage] = useState<Stage>("problem");
  const [challengeId, setChallengeId] = useState("");
  const [examples, setExamples] = useState<TrainingExample[]>([]);
  const [exampleText, setExampleText] = useState("");
  const [exampleLabelId, setExampleLabelId] = useState("");
  const [testInput, setTestInput] = useState("");
  const [expectedLabelId, setExpectedLabelId] = useState("");
  const [latestTest, setLatestTest] = useState<ClassifierTestResult | null>(null);
  const [tests, setTests] = useState<ClassifierTestResult[]>([]);
  const [improvementDone, setImprovementDone] = useState(false);
  const [improvement, setImprovement] = useState("");
  const [reflection, setReflection] = useState("");
  const [projectName, setProjectName] = useState("");
  const [savedArtifactId, setSavedArtifactId] = useState("");

  const challenge = getClassifierChallenge(challengeId);
  const stageIndex = STAGES.findIndex((item) => item.id === stage);
  const trainingReady = challenge ? canTrainClassifier(examples, challenge.labels) : false;

  const improvementCandidate = useMemo(() => {
    if (tests.length === 0) return null;
    return (
      tests.find((result) => !result.correct) ??
      [...tests].sort((a, b) => a.confidence - b.confidence)[0]
    );
  }, [tests]);

  function chooseChallenge(id: string) {
    const next = getClassifierChallenge(id);
    if (!next) return;
    setChallengeId(next.id);
    setExamples(next.seedExamples.map((item) => ({ ...item })));
    setExampleLabelId(next.labels[0].id);
    setProjectName(`${next.title} model`);
    setTests([]);
    setLatestTest(null);
    setImprovementDone(false);
    setImprovement("");
    setReflection("");
    setSavedArtifactId("");
  }

  function addExample() {
    const text = exampleText.trim();
    if (!text || !exampleLabelId) return;
    setExamples((current) => [
      ...current,
      { id: newId("training"), text, labelId: exampleLabelId },
    ]);
    setExampleText("");
  }

  function runTest() {
    if (!challenge || !testInput.trim() || !expectedLabelId) return;
    const prediction = classifyText(examples, challenge.labels, testInput.trim());
    const result: ClassifierTestResult = {
      ...prediction,
      expectedLabelId,
      correct: prediction.predictedLabelId === expectedLabelId,
    };
    setLatestTest(result);
    setTests((current) => [...current, result]);
  }

  function prepareAnotherTest(input = "") {
    setTestInput(input);
    setExpectedLabelId("");
    setLatestTest(null);
  }

  function improveModel() {
    if (!challenge || !improvementCandidate || improvementDone) return;
    const expected = challenge.labels.find(
      (label) => label.id === improvementCandidate.expectedLabelId,
    );
    setExamples((current) => [
      ...current,
      {
        id: newId("correction"),
        text: improvementCandidate.input,
        labelId: improvementCandidate.expectedLabelId,
      },
    ]);
    setImprovement(
      `Added “${improvementCandidate.input}” as a ${expected?.name ?? "corrected"} example.`,
    );
    setImprovementDone(true);
  }

  function saveProject() {
    if (!challenge || !learner || !hydrated || savedArtifactId) return;
    const id = newId("artifact");
    saveArtifact({
      id,
      learnerId: learner.id,
      missionId: "ai-classifier-studio",
      sessionId: sessionId.current,
      title: projectName.trim() || `${challenge.title} model`,
      format: "data-projects",
      createdAt: nowIso(),
      learnerContribution: `I chose the problem, labelled ${examples.length} examples and decided the correct answers for each test.`,
      aiContribution: "Nova ran a local word-pattern simulation and showed why it made each prediction.",
      learnerChanges: improvement,
      classifier: {
        challengeId: challenge.id,
        decisionQuestion: challenge.decisionQuestion,
        labels: challenge.labels,
        trainingExamples: examples,
        tests,
        improvement,
        reflection: reflection.trim(),
        modelKind: "local-word-pattern-classifier",
      },
    });
    setSavedArtifactId(id);
  }

  function resetStudio() {
    sessionId.current = newId("classifier_session");
    setStage("problem");
    setChallengeId("");
    setExamples([]);
    setExampleText("");
    setExampleLabelId("");
    setTests([]);
    setLatestTest(null);
    setImprovementDone(false);
    setImprovement("");
    setReflection("");
    setProjectName("");
    setSavedArtifactId("");
  }

  return (
    <div className="space-y-6">
      <Card tone="cyan">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Badge tone="success" icon="🧠">Thinking first</Badge>
            <h2 className="mt-3 font-display text-h2 text-ink">Build a model from examples</h2>
            <p className="mt-1 max-w-3xl text-ink-muted">
              This is a small, explainable word-pattern classifier. It runs locally and is not a live generative AI.
            </p>
          </div>
          <Badge tone="neutral">No score · no leaderboard</Badge>
        </div>
        <ProgressBar
          value={stageIndex + 1}
          max={STAGES.length}
          label={`Step ${stageIndex + 1} of ${STAGES.length} · ${STAGES[stageIndex].label}`}
          showValue
          className="mt-5"
        />
      </Card>

      {stage === "problem" ? (
        <ProblemStep selectedId={challengeId} onChoose={chooseChallenge} />
      ) : null}

      {stage === "examples" && challenge ? (
        <ExamplesStep
          labels={challenge.labels}
          examples={examples}
          exampleText={exampleText}
          exampleLabelId={exampleLabelId}
          onTextChange={setExampleText}
          onLabelChange={setExampleLabelId}
          onAdd={addExample}
          onRemove={(id) => setExamples((current) => current.filter((item) => item.id !== id))}
        />
      ) : null}

      {stage === "train" && challenge ? (
        <TrainStep labels={challenge.labels} examples={examples} />
      ) : null}

      {stage === "test" && challenge ? (
        <TestStep
          labels={challenge.labels}
          examples={examples}
          suggestions={challenge.testCases.map((item) => item.input)}
          input={testInput}
          expectedLabelId={expectedLabelId}
          latest={latestTest}
          testCount={tests.length}
          onInputChange={(value) => {
            setTestInput(value);
            setLatestTest(null);
          }}
          onExpectedChange={setExpectedLabelId}
          onRun={runTest}
          onAnother={prepareAnotherTest}
        />
      ) : null}

      {stage === "improve" && challenge && improvementCandidate ? (
        <ImproveStep
          labels={challenge.labels}
          examples={examples}
          candidate={improvementCandidate}
          done={improvementDone}
          improvement={improvement}
          reflection={reflection}
          onImprove={improveModel}
          onReflectionChange={setReflection}
        />
      ) : null}

      {stage === "save" && challenge ? (
        <SaveStep
          challengeTitle={challenge.title}
          exampleCount={examples.length}
          testCount={tests.length}
          projectName={projectName}
          savedArtifactId={savedArtifactId}
          learnerAvailable={Boolean(learner)}
          hydrated={hydrated}
          onProjectNameChange={setProjectName}
          onSave={saveProject}
          onReset={resetStudio}
        />
      ) : null}

      {!savedArtifactId ? (
        <StageActions
          stage={stage}
          challengeSelected={Boolean(challenge)}
          trainingReady={trainingReady}
          testCount={tests.length}
          improvementReady={improvementDone && reflection.trim().length >= 10}
          onBack={() => {
            const previous = STAGES[Math.max(0, stageIndex - 1)].id;
            setStage(previous);
          }}
          onNext={() => {
            const next = STAGES[Math.min(STAGES.length - 1, stageIndex + 1)].id;
            setStage(next);
            if (next === "test") prepareAnotherTest(challenge?.testCases[0]?.input ?? "");
          }}
        />
      ) : null}
    </div>
  );
}

function ProblemStep({ selectedId, onChoose }: { selectedId: string; onChoose: (id: string) => void }) {
  return (
    <section aria-labelledby="choose-problem-title">
      <h2 id="choose-problem-title" className="text-h2 text-ink">1. Choose a problem</h2>
      <p className="mt-1 text-ink-muted">Start with the decision—not the technology.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {CLASSIFIER_CHALLENGES.map((challenge) => {
          const selected = challenge.id === selectedId;
          return (
            <button
              key={challenge.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onChoose(challenge.id)}
              className={`rounded-card p-5 text-left ring-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus ${
                selected
                  ? "bg-primary/15 ring-primary shadow-glow-cyan"
                  : "bg-surface/80 ring-border hover:-translate-y-1 hover:ring-border-strong"
              }`}
            >
              <span className="text-4xl" aria-hidden>{challenge.icon}</span>
              <h3 className="mt-3 font-display text-h3 text-ink">{challenge.title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{challenge.description}</p>
              <p className="mt-4 text-sm font-semibold text-cyan-300">{challenge.decisionQuestion}</p>
            </button>
          );
        })}
      </div>
      {selectedId ? (
        <Card tone="purple" className="mt-5">
          <p className="font-semibold text-ink">Reality check</p>
          <p className="mt-1 text-sm text-ink-muted">
            {getClassifierChallenge(selectedId)?.realWorldNote}
          </p>
        </Card>
      ) : null}
    </section>
  );
}

function ExamplesStep({
  labels,
  examples,
  exampleText,
  exampleLabelId,
  onTextChange,
  onLabelChange,
  onAdd,
  onRemove,
}: {
  labels: [ClassifierLabel, ClassifierLabel];
  examples: TrainingExample[];
  exampleText: string;
  exampleLabelId: string;
  onTextChange: (value: string) => void;
  onLabelChange: (value: string) => void;
  onAdd: () => void;
  onRemove: (id: string) => void;
}) {
  return (
    <section aria-labelledby="teach-model-title">
      <h2 id="teach-model-title" className="text-h2 text-ink">2. Teach with labelled examples</h2>
      <p className="mt-1 text-ink-muted">The labels are answers you provide. The model looks for repeated words inside them.</p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {labels.map((label) => {
          const mine = examples.filter((item) => item.labelId === label.id);
          return (
            <Card key={label.id} style={{ borderTop: `4px solid ${label.color}` }}>
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-display text-h3 text-ink"><span aria-hidden>{label.icon}</span> {label.name}</h3>
                <Badge tone={mine.length >= 3 ? "success" : "neutral"}>{mine.length} examples</Badge>
              </div>
              <ul className="mt-4 space-y-2">
                {mine.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 rounded-field bg-space-900/55 px-3 py-2 ring-1 ring-border">
                    <span className="text-sm text-ink">{item.text}</span>
                    <button type="button" onClick={() => onRemove(item.id)} className="text-xs font-semibold text-ink-faint hover:text-danger" aria-label={`Remove ${item.text}`}>Remove</button>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>

      <Card tone="cyan" className="mt-5">
        <label htmlFor="training-example" className="font-display font-semibold text-ink">Add your own example</label>
        <div className="mt-3 grid gap-3 lg:grid-cols-[1fr_auto_auto]">
          <input
            id="training-example"
            value={exampleText}
            onChange={(event) => onTextChange(event.target.value)}
            placeholder="Describe one new example"
            className="min-h-touch rounded-field bg-space-900/70 px-4 text-ink ring-1 ring-border focus-visible:ring-2 focus-visible:ring-focus"
          />
          <select
            aria-label="Correct label for new example"
            value={exampleLabelId}
            onChange={(event) => onLabelChange(event.target.value)}
            className="min-h-touch rounded-field bg-space-900 px-4 text-ink ring-1 ring-border focus-visible:ring-2 focus-visible:ring-focus"
          >
            {labels.map((label) => <option key={label.id} value={label.id}>{label.name}</option>)}
          </select>
          <Button onClick={onAdd} disabled={!exampleText.trim()}>Add example</Button>
        </div>
        <p className="mt-3 text-sm text-ink-muted">You need at least three examples for each label. More varied examples usually make patterns more useful.</p>
      </Card>
    </section>
  );
}

function TrainStep({ labels, examples }: { labels: [ClassifierLabel, ClassifierLabel]; examples: TrainingExample[] }) {
  return (
    <section aria-labelledby="train-title">
      <h2 id="train-title" className="text-h2 text-ink">3. Train the model</h2>
      <p className="mt-1 text-ink-muted">Training counts the useful words connected to each label. You can inspect what it learned.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {labels.map((label) => (
          <Card key={label.id} tone="cyan">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-h3 text-ink"><span aria-hidden>{label.icon}</span> {label.name}</h3>
              <Badge tone="success">Trained</Badge>
            </div>
            <p className="mt-3 text-sm text-ink-muted">Strong words from your examples:</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {topFeatures(examples, label.id).map((word) => (
                <span key={word} className="rounded-pill px-3 py-1 text-sm font-semibold text-ink ring-1 ring-border" style={{ backgroundColor: `${label.color}22` }}>{word}</span>
              ))}
            </div>
          </Card>
        ))}
      </div>
      <Card tone="purple" className="mt-5">
        <h3 className="font-display text-h3 text-ink">What this model cannot do</h3>
        <p className="mt-2 text-ink-muted">It does not understand meaning like a person. It only compares words from your examples, so unfamiliar or ambiguous inputs can produce weak guesses.</p>
      </Card>
    </section>
  );
}

function TestStep({
  labels,
  examples,
  suggestions,
  input,
  expectedLabelId,
  latest,
  testCount,
  onInputChange,
  onExpectedChange,
  onRun,
  onAnother,
}: {
  labels: [ClassifierLabel, ClassifierLabel];
  examples: TrainingExample[];
  suggestions: string[];
  input: string;
  expectedLabelId: string;
  latest: ClassifierTestResult | null;
  testCount: number;
  onInputChange: (value: string) => void;
  onExpectedChange: (value: string) => void;
  onRun: () => void;
  onAnother: (input?: string) => void;
}) {
  return (
    <section aria-labelledby="test-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 id="test-title" className="text-h2 text-ink">4. Test a new example</h2><p className="mt-1 text-ink-muted">Decide the correct answer yourself before revealing the model’s prediction.</p></div>
        <Badge tone={testCount >= 2 ? "success" : "neutral"}>{testCount} tests run</Badge>
      </div>

      <Card className="mt-5">
        <label htmlFor="test-input" className="font-display font-semibold text-ink">New input</label>
        <input
          id="test-input"
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
          placeholder="Type something the model has not seen"
          className="mt-3 min-h-touch w-full rounded-field bg-space-900/70 px-4 text-ink ring-1 ring-border focus-visible:ring-2 focus-visible:ring-focus"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button key={suggestion} type="button" onClick={() => onAnother(suggestion)} className="rounded-pill bg-surface-raised px-3 py-1.5 text-sm text-ink-muted ring-1 ring-border hover:text-ink">{suggestion}</button>
          ))}
        </div>

        <fieldset className="mt-5">
          <legend className="font-display font-semibold text-ink">What should the correct label be?</legend>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {labels.map((label) => (
              <button
                key={label.id}
                type="button"
                aria-pressed={expectedLabelId === label.id}
                onClick={() => onExpectedChange(label.id)}
                className={`min-h-touch rounded-field px-4 text-left font-semibold ring-1 ${expectedLabelId === label.id ? "bg-primary/15 text-ink ring-primary" : "bg-surface-raised text-ink-muted ring-border"}`}
              >
                <span aria-hidden>{label.icon}</span> {label.name}
              </button>
            ))}
          </div>
        </fieldset>

        {!latest ? (
          <div className="mt-5 flex justify-end"><Button onClick={onRun} disabled={!input.trim() || !expectedLabelId}>Reveal model prediction</Button></div>
        ) : null}
      </Card>

      {latest ? <PredictionPanel result={latest} labels={labels} examples={examples} onAnother={() => onAnother()} /> : null}
    </section>
  );
}

function PredictionPanel({ result, labels, examples, onAnother }: { result: ClassifierTestResult; labels: [ClassifierLabel, ClassifierLabel]; examples: TrainingExample[]; onAnother: () => void }) {
  const predicted = labels.find((label) => label.id === result.predictedLabelId);
  const expected = labels.find((label) => label.id === result.expectedLabelId);
  return (
    <Card tone={result.correct ? "cyan" : "purple"} className="mt-5" role="status">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-sm font-semibold uppercase tracking-wide text-cyan-300">Model prediction</p><h3 className="mt-1 font-display text-h2 text-ink">{predicted?.icon} {predicted?.name}</h3></div>
        <Badge tone={result.correct ? "success" : "warning"}>{result.correct ? "Matches your answer" : `You chose ${expected?.name}`}</Badge>
      </div>
      <div className="mt-5 space-y-3">
        {result.scores.map((score) => {
          const label = labels.find((item) => item.id === score.labelId);
          return (
            <div key={score.labelId}>
              <div className="mb-1 flex justify-between text-sm"><span className="font-semibold text-ink">{label?.name}</span><span className="text-ink-muted">{score.percent}% pattern match</span></div>
              <div className="h-3 overflow-hidden rounded-pill bg-space-900 ring-1 ring-border"><div className="h-full rounded-pill" style={{ width: `${score.percent}%`, backgroundColor: label?.color }} /></div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 rounded-field bg-space-900/55 p-3 text-sm text-ink-muted">{result.explanation}</p>
      <p className="mt-2 text-xs text-ink-faint">These percentages compare this model’s word counts. They are not a guarantee and are not a learner score. Training set: {examples.length} examples.</p>
      <div className="mt-4"><Button variant="secondary" onClick={onAnother}>Test another example</Button></div>
    </Card>
  );
}

function ImproveStep({ labels, examples, candidate, done, improvement, reflection, onImprove, onReflectionChange }: { labels: [ClassifierLabel, ClassifierLabel]; examples: TrainingExample[]; candidate: ClassifierTestResult; done: boolean; improvement: string; reflection: string; onImprove: () => void; onReflectionChange: (value: string) => void }) {
  const expected = labels.find((label) => label.id === candidate.expectedLabelId);
  const after = classifyText(examples, labels, candidate.input);
  return (
    <section aria-labelledby="improve-title">
      <h2 id="improve-title" className="text-h2 text-ink">5. Improve from evidence</h2>
      <p className="mt-1 text-ink-muted">Use a mistake—or the least confident test—to make the training data stronger.</p>
      <Card tone="purple" className="mt-5">
        <p className="text-sm font-semibold uppercase tracking-wide text-purple-200">Example to strengthen</p>
        <p className="mt-2 font-display text-h3 text-ink">“{candidate.input}”</p>
        <p className="mt-2 text-ink-muted">Correct label: {expected?.icon} {expected?.name}</p>
        {!done ? <div className="mt-5"><Button onClick={onImprove}>Add correction and retrain</Button></div> : (
          <div className="mt-5 rounded-field bg-success/10 p-4 ring-1 ring-success/40"><p className="font-semibold text-success">Model updated</p><p className="mt-1 text-sm text-ink-muted">{improvement}</p><p className="mt-2 text-sm text-ink">New prediction: {labels.find((label) => label.id === after.predictedLabelId)?.name} · {after.confidence}% pattern match</p></div>
        )}
      </Card>
      <Card className="mt-5">
        <label htmlFor="classifier-reflection" className="font-display text-lg font-semibold text-ink">What did this test teach you about training data?</label>
        <textarea id="classifier-reflection" rows={4} value={reflection} onChange={(event) => onReflectionChange(event.target.value)} placeholder="For example: One repeated word was not enough, so I added a more varied example…" className="mt-3 w-full rounded-field bg-space-900/70 p-4 text-ink ring-1 ring-border focus-visible:ring-2 focus-visible:ring-focus" />
        <p className="mt-2 text-xs text-ink-faint">Write at least one complete thought before finishing.</p>
      </Card>
    </section>
  );
}

function SaveStep({ challengeTitle, exampleCount, testCount, projectName, savedArtifactId, learnerAvailable, hydrated, onProjectNameChange, onSave, onReset }: { challengeTitle: string; exampleCount: number; testCount: number; projectName: string; savedArtifactId: string; learnerAvailable: boolean; hydrated: boolean; onProjectNameChange: (value: string) => void; onSave: () => void; onReset: () => void }) {
  return (
    <section aria-labelledby="save-title">
      <h2 id="save-title" className="text-h2 text-ink">6. Save your AI project</h2>
      <Card tone="cyan" className="mt-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <SummaryStat label="Problem" value={challengeTitle} />
          <SummaryStat label="Training data" value={`${exampleCount} examples`} />
          <SummaryStat label="Testing" value={`${testCount} trials`} />
        </div>
        <label htmlFor="classifier-project-name" className="mt-6 block font-display font-semibold text-ink">Project name</label>
        <input id="classifier-project-name" value={projectName} onChange={(event) => onProjectNameChange(event.target.value)} className="mt-2 min-h-touch w-full rounded-field bg-space-900/70 px-4 text-ink ring-1 ring-border focus-visible:ring-2 focus-visible:ring-focus" />

        {!learnerAvailable && hydrated ? (
          <div className="mt-5 rounded-field bg-warning/10 p-4 ring-1 ring-warning/40"><p className="font-semibold text-ink">Choose a learner profile to save this project.</p><div className="mt-3"><ButtonLink href="/" variant="secondary">Choose profile</ButtonLink></div></div>
        ) : null}

        {!savedArtifactId ? (
          <div className="mt-5"><Button onClick={onSave} disabled={!hydrated || !learnerAvailable || !projectName.trim()} leadingIcon="💾">Save to My Projects</Button></div>
        ) : (
          <div className="mt-5 rounded-card bg-success/10 p-5 ring-1 ring-success/40" role="status"><h3 className="font-display text-h3 text-ink">Project saved locally</h3><p className="mt-1 text-sm text-ink-muted">Your data, tests and reflection are now in your private portfolio.</p><div className="mt-4 flex flex-wrap gap-3"><ButtonLink href={`/creations/${savedArtifactId}`}>Open project</ButtonLink><Button variant="secondary" onClick={onReset}>Build another model</Button></div></div>
        )}
      </Card>
    </section>
  );
}

function SummaryStat({ label, value }: { label: string; value: string }) {
  return <div className="rounded-field bg-space-900/55 p-4 ring-1 ring-border"><p className="text-xs font-semibold uppercase tracking-wide text-cyan-300">{label}</p><p className="mt-1 font-display font-semibold text-ink">{value}</p></div>;
}

function StageActions({ stage, challengeSelected, trainingReady, testCount, improvementReady, onBack, onNext }: { stage: Stage; challengeSelected: boolean; trainingReady: boolean; testCount: number; improvementReady: boolean; onBack: () => void; onNext: () => void }) {
  const canNext =
    (stage === "problem" && challengeSelected) ||
    (stage === "examples" && trainingReady) ||
    stage === "train" ||
    (stage === "test" && testCount >= 2) ||
    (stage === "improve" && improvementReady);
  if (stage === "save") return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
      {stage !== "problem" ? <Button variant="secondary" leadingIcon="←" onClick={onBack}>Back</Button> : <span />}
      <Button onClick={onNext} disabled={!canNext} trailingIcon="→">
        {stage === "problem" ? "Teach this model" : stage === "examples" ? "Train my model" : stage === "train" ? "Test the model" : stage === "test" ? "Improve the model" : "Finish project"}
      </Button>
    </div>
  );
}
