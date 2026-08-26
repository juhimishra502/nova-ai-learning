"use client";

import { PageContainer } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { OptionChip } from "@/components/setup/controls";
import { useAppState } from "@/lib/data/AppStateProvider";
import { LinearMission, type MissionStep } from "@/components/curriculum/LinearMission";

const MISSION_ID = "verification-lab";

const CLAIM = "Frostpaws can survive a whole winter with no food at all.";
const CARDS = [
  { id: "c1", source: "Field guide", text: "Frostpaws slow down and rest often in winter." },
  { id: "c2", source: "Observation log", text: "A Frostpaw was seen eating stored berries in midwinter." },
  { id: "c3", source: "Ranger note", text: "Frostpaws lose weight but survive short gaps without food." },
];

type Mark = "support" | "conflict" | "none";
function marks(model: Record<string, unknown>): Record<string, Mark> {
  return (model.marks as Record<string, Mark>) ?? {};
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

function EvidenceMarker({ model, patch, want }: { model: Record<string, unknown>; patch: (p: Record<string, unknown>) => void; want: Mark }) {
  const current = marks(model);
  const setMark = (id: string, mark: Mark) => patch({ marks: { ...current, [id]: current[id] === mark ? "none" : mark } });
  return (
    <ul className="flex flex-col gap-3">
      {CARDS.map((c) => (
        <li key={c.id} className="rounded-field bg-space-900/50 p-3 ring-1 ring-border">
          <p className="text-sm text-ink-muted">{c.source}</p>
          <p className="text-ink">{c.text}</p>
          <div className="mt-2">
            <OptionChip selected={current[c.id] === want} onToggle={() => setMark(c.id, want)}>
              Mark as {want === "support" ? "supporting" : "conflicting"}
            </OptionChip>
          </div>
        </li>
      ))}
    </ul>
  );
}

const STEPS: MissionStep[] = [
  {
    key: "predict",
    label: "Predict",
    title: "Predict whether the claim is reliable",
    evidence: { type: "prediction_made", conceptId: "hallucinations-and-verification" },
    isComplete: (m) => !!m.prediction,
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <p className="rounded-field bg-white/5 p-3 text-ink ring-1 ring-border">Claim: &ldquo;{CLAIM}&rdquo;</p>
        <p>Before checking anything, predict how reliable this claim is.</p>
        <Choices
          options={[["reliable", "Reliable"], ["unsure", "Not sure"], ["unreliable", "Unreliable"]]}
          value={str(model, "prediction")}
          onPick={(v) => patch({ prediction: v })}
        />
      </div>
    ),
  },
  {
    key: "parts",
    label: "Parts",
    title: "Identify the claim's parts",
    isComplete: (m) => !!m.keyPart,
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <p>Which part of the claim is the strongest thing that would need to be true?</p>
        <Choices
          options={[
            ["whole-winter", "“a whole winter”"],
            ["no-food", "“no food at all”"],
            ["survive", "“can survive”"],
          ]}
          value={str(model, "keyPart")}
          onPick={(v) => patch({ keyPart: v })}
        />
      </div>
    ),
  },
  {
    key: "inspect",
    label: "Inspect",
    title: "Inspect the evidence cards",
    evidence: { type: "source_checked", conceptId: "hallucinations-and-verification" },
    isComplete: (m) => !!m.inspected,
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <ul className="flex flex-col gap-2">
          {CARDS.map((c) => (
            <li key={c.id} className="rounded-field bg-space-900/50 p-3 ring-1 ring-border">
              <p className="text-sm text-ink-muted">{c.source}</p>
              <p className="text-ink">{c.text}</p>
            </li>
          ))}
        </ul>
        <OptionChip selected={!!model.inspected} onToggle={() => patch({ inspected: !model.inspected })}>
          I&apos;ve read each card
        </OptionChip>
      </div>
    ),
  },
  {
    key: "support",
    label: "Support",
    title: "Mark supporting evidence",
    isComplete: (m) => Object.values(marks(m)).includes("support"),
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <p>Mark any card that supports the claim.</p>
        <EvidenceMarker model={model} patch={patch} want="support" />
      </div>
    ),
  },
  {
    key: "conflict",
    label: "Conflict",
    title: "Mark conflicting evidence",
    evidence: { type: "comparison_completed", conceptId: "hallucinations-and-verification" },
    isComplete: (m) => Object.values(marks(m)).includes("conflict"),
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <p>Now mark any card that conflicts with the claim.</p>
        <EvidenceMarker model={model} patch={patch} want="conflict" />
      </div>
    ),
  },
  {
    key: "revise",
    label: "Revise",
    title: "Revise the claim",
    evidence: { type: "revision_made", conceptId: "hallucinations-and-verification" },
    isComplete: (m) => !!m.revised,
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <p>Choose a revised claim that better fits the evidence.</p>
        <Choices
          options={[
            ["short-gaps", "Frostpaws can survive short food gaps in winter."],
            ["some-food", "Frostpaws need some food to survive winter."],
            ["unchanged", "Keep the original claim unchanged."],
          ]}
          value={str(model, "revised")}
          onPick={(v) => patch({ revised: v })}
        />
      </div>
    ),
  },
  {
    key: "explain",
    label: "Explain",
    title: "Explain your confidence level",
    evidence: { type: "decision_explained", conceptId: "hallucinations-and-verification" },
    freeText: true,
    isComplete: (m) => !!m.confidence && str(m, "confidenceWhy").trim().length >= 10,
    render: ({ model, patch }) => (
      <div className="space-y-3">
        <p>How confident are you in the original claim, and why?</p>
        <Choices
          options={[["supported", "Supported"], ["uncertain", "Uncertain"], ["unsupported", "Unsupported"]]}
          value={str(model, "confidence")}
          onPick={(v) => patch({ confidence: v })}
        />
        <Explain label="Explain your confidence in one or two sentences." value={str(model, "confidenceWhy")} onChange={(v) => patch({ confidenceWhy: v })} />
      </div>
    ),
  },
  {
    key: "reflect",
    label: "Reflect",
    title: "Reflect on what is still uncertain",
    freeText: true,
    isComplete: (m) => str(m, "reflection").trim().length >= 10,
    render: ({ model, patch }) => (
      <Explain label="What evidence would change your mind?" value={str(model, "reflection")} onChange={(v) => patch({ reflection: v })} />
    ),
  },
];

export function VerificationLab() {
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
