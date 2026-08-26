"use client";

import { PageContainer } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { OptionChip } from "@/components/setup/controls";
import { useAppState } from "@/lib/data/AppStateProvider";
import { LinearMission, type MissionStep } from "@/components/curriculum/LinearMission";

const MISSION_ID = "fairness-detective";
const GROUP_A = "Sunwing";
const GROUP_B = "Frostpaw";
const BASE_A = 8;
const BASE_B = 2;

function num(model: Record<string, unknown>, key: string): number {
  return typeof model[key] === "number" ? (model[key] as number) : 0;
}
function str(model: Record<string, unknown>, key: string): string {
  return typeof model[key] === "string" ? (model[key] as string) : "";
}

function Choices({ options, value, onPick }: { options: [string, string][]; value: string; onPick: (v: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(([v, label]) => (
        <OptionChip key={v} selected={value === v} onToggle={() => onPick(v)}>
          {label}
        </OptionChip>
      ))}
    </div>
  );
}

function Explain({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-display font-semibold text-ink">{label}</span>
      <textarea
        value={value}
        maxLength={500}
        rows={3}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      />
      <span className="text-xs text-ink-faint">Write at least a sentence.</span>
    </label>
  );
}

const STEPS: MissionStep[] = [
  {
    key: "predict",
    label: "Predict",
    title: "Predict the outcome",
    evidence: { type: "prediction_made", conceptId: "bias-and-fairness" },
    isComplete: (m) => !!m.prediction,
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <p>
          A recommender was trained on creature photos. It will suggest which creatures are &ldquo;popular&rdquo;.
          Before you look, predict: will its suggestions be fair to both kinds of creature?
        </p>
        <Choices
          options={[["fair", "Fair"], ["unfair", "Unfair"], ["unsure", "Not sure"]]}
          value={str(model, "prediction")}
          onPick={(v) => patch({ prediction: v })}
        />
      </div>
    ),
  },
  {
    key: "inspect",
    label: "Inspect",
    title: "Inspect the example data",
    isComplete: (m) => !!m.inspected,
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <p>Here are the examples the recommender learned from. Count each group.</p>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="text-ink-muted">
              <th className="py-1">Creature group</th>
              <th className="py-1">Example photos</th>
            </tr>
          </thead>
          <tbody className="text-ink">
            <tr><td className="py-1">{GROUP_A}</td><td>{BASE_A}</td></tr>
            <tr><td className="py-1">{GROUP_B}</td><td>{BASE_B}</td></tr>
          </tbody>
        </table>
        <OptionChip selected={!!model.inspected} onToggle={() => patch({ inspected: !model.inspected })}>
          I&apos;ve looked at each group
        </OptionChip>
      </div>
    ),
  },
  {
    key: "identify",
    label: "Identify",
    title: "Identify missing or overrepresented examples",
    evidence: { type: "risk_identified", conceptId: "bias-and-fairness" },
    isComplete: (m) => !!m.underGroup,
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <p>Which group has too few examples for the recommender to learn from?</p>
        <Choices
          options={[["a", `${GROUP_A} (${BASE_A})`], ["b", `${GROUP_B} (${BASE_B})`]]}
          value={str(model, "underGroup")}
          onPick={(v) => patch({ underGroup: v })}
        />
      </div>
    ),
  },
  {
    key: "choose",
    label: "Choose",
    title: "Choose new examples",
    evidence: { type: "revision_made", conceptId: "bias-and-fairness" },
    isComplete: (m) => num(m, "added") >= 1,
    render: ({ model, patch }) => {
      const added = num(model, "added");
      return (
        <div className="space-y-3">
          <p>
            Add example photos to balance the set. You decide how many — there is no single right number.
          </p>
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => patch({ added: Math.max(0, added - 1) })} aria-label="Remove an example">
              −
            </Button>
            <span className="min-w-[8rem] text-center text-ink">
              {GROUP_B}: {BASE_B + added} examples
            </span>
            <Button variant="secondary" size="sm" onClick={() => patch({ added: added + 1 })} aria-label="Add an example">
              +
            </Button>
          </div>
        </div>
      );
    },
  },
  {
    key: "test",
    label: "Test",
    title: "Test the revised data",
    evidence: { type: "test_completed", conceptId: "bias-and-fairness" },
    isComplete: (m) => !!m.tested,
    render: ({ model, patch }) => {
      const after = BASE_B + num(model, "added");
      const balanced = Math.abs(BASE_A - after) <= 2;
      return (
        <div className="space-y-3">
          <p>Run the recommender again on your revised examples.</p>
          <Button onClick={() => patch({ tested: true, balanced })}>Run the test</Button>
          {model.tested ? (
            <p className="text-ink">
              Result: with {after} {GROUP_B} examples, the recommender {balanced ? "treats both groups more evenly" : `still favors ${GROUP_A}`}.
            </p>
          ) : null}
        </div>
      );
    },
  },
  {
    key: "compare",
    label: "Compare",
    title: "Compare the outcomes",
    evidence: { type: "comparison_completed", conceptId: "bias-and-fairness" },
    isComplete: (m) => !!m.fairerChoice,
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <p>
          Before: the recommender favored {GROUP_A}. After your change: {model.balanced ? "the groups are more even." : `it still leans toward ${GROUP_A}.`}
        </p>
        <p>Which version is fairer?</p>
        <Choices
          options={[["before", "The original"], ["after", "My revised version"]]}
          value={str(model, "fairerChoice")}
          onPick={(v) => patch({ fairerChoice: v })}
        />
      </div>
    ),
  },
  {
    key: "explain",
    label: "Explain",
    title: "Explain one fairness decision",
    evidence: { type: "decision_explained", conceptId: "bias-and-fairness" },
    freeText: true,
    isComplete: (m) => str(m, "decision").trim().length >= 10,
    render: ({ model, patch }) => (
      <Explain
        label="Explain one fairness decision you made and why."
        value={str(model, "decision")}
        onChange={(v) => patch({ decision: v })}
      />
    ),
  },
  {
    key: "reflect",
    label: "Reflect",
    title: "Reflect on a limitation",
    freeText: true,
    isComplete: (m) => str(m, "reflection").trim().length >= 10,
    render: ({ model, patch }) => (
      <Explain
        label="What does your fix still not solve?"
        value={str(model, "reflection")}
        onChange={(v) => patch({ reflection: v })}
      />
    ),
  },
];

export function FairnessDetective() {
  const { state, hydrated } = useAppState();
  if (!hydrated) {
    return (
      <PageContainer>
        <div role="status" className="py-24 text-center text-ink-muted">Loading…</div>
      </PageContainer>
    );
  }
  const learner = state.learners.find((l) => l.id === state.activeLearnerId) ?? null;
  if (!learner) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <h1 className="text-h1 text-ink">Choose a learner first</h1>
          <p className="mt-2 text-ink-muted">Missions belong to a learner profile.</p>
          <ButtonLink href="/" className="mt-4">Go to start</ButtonLink>
        </Card>
      </PageContainer>
    );
  }
  return <LinearMission learner={learner} missionId={MISSION_ID} steps={STEPS} />;
}
