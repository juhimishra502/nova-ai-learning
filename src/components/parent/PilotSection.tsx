"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { OptionChip } from "@/components/setup/controls";
import { SelectField } from "@/components/ui/SelectField";
import { useAppState } from "@/lib/data/AppStateProvider";
import { bandForAge } from "@/lib/data/bands";
import { buildPilotSignals } from "@/lib/pilot/signals";
import { buildParentFeedback } from "@/lib/pilot/feedback";
import { buildPilotExport, toPilotCsv } from "@/lib/pilot/pilotExport";
import { COMMENT_MAX, MAIN_CONCERNS, type MainConcern, type PilotFeedback, type Rating, type YesMaybeNo } from "@/lib/pilot/types";
import type { LearnerProfile, ParentProfile } from "@/lib/data/types";

function download(name: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

/** Local pilot signals, parent feedback, and pseudonymized pilot export. */
export function PilotSection({
  parent,
  learner,
  onNote,
}: {
  parent: ParentProfile;
  learner: LearnerProfile;
  onNote: (msg: string) => void;
}) {
  const app = useAppState();
  const [includeComments, setIncludeComments] = useState(false);

  const signals = buildPilotSignals({
    learnerId: learner.id,
    feedback: app.state.pilotFeedback,
    sessions: app.state.sessions,
    artifacts: app.state.artifacts,
    completedActivities: app.state.completedActivities,
    evidence: app.state.evidence,
  });

  const parentFeedback = app.state.pilotFeedback.find(
    (f) => f.id === `pf_${learner.id}` && f.feedbackType === "parent",
  );

  function exportPilot(format: "json" | "csv") {
    const exp = buildPilotExport(app.state, parent, { includeComments });
    if (format === "json") {
      download(`nova-pilot-${learner.displayName || "export"}.json`.replace(/\s+/g, "-"), "application/json", JSON.stringify(exp, null, 2));
    } else {
      download(`nova-pilot-${learner.displayName || "export"}.csv`.replace(/\s+/g, "-"), "text/csv", toPilotCsv(exp));
    }
    onNote(`Pilot research export (${format.toUpperCase()}) downloaded.`);
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Pilot signals */}
      <section>
        <h2 className="text-h2 text-ink">Pilot signals</h2>
        <p className="mb-3 mt-0.5 text-sm text-ink-muted">Local pilot signals, not grades or ability measures. They describe activity only and never compare learners.</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Missions started" value={String(signals.missionsStarted)} />
          <Stat label="Missions completed" value={String(signals.missionsCompleted)} />
          <Stat label="Creations saved" value={String(signals.creationsSaved)} />
          <Stat label="Creations revised" value={String(signals.creationsRevised)} />
        </div>
        {signals.insufficient ? (
          <p className="mt-3 rounded-field bg-white/5 p-3 text-sm text-ink-muted ring-1 ring-border">
            Not enough responses for a useful summary. ({signals.feedbackResponses} feedback response{signals.feedbackResponses === 1 ? "" : "s"} so far.)
          </p>
        ) : (
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Avg. enjoyment" value={`${signals.averageEnjoyment}/5`} />
            <Stat label="Avg. ownership" value={`${signals.averageOwnership}/5`} />
            <Stat label="Help “about right”" value={`${signals.pctHelpAboutRight}%`} />
            <Stat label="Would continue" value={`${signals.pctWouldContinue}%`} />
          </div>
        )}
      </section>

      {/* Parent feedback */}
      <ParentFeedback parent={parent} learner={learner} existing={parentFeedback} onNote={onNote} />

      {/* Pilot research export */}
      <section>
        <h2 className="text-h2 text-ink">Pilot research export</h2>
        <p className="mb-3 mt-0.5 text-sm text-ink-muted">
          A pseudonymized export for a supervised product pilot. It excludes names, PINs, and raw creation content by default, and does <strong>not</strong> represent a cognitive assessment.
        </p>
        <label className="mb-3 flex items-start gap-3 rounded-field bg-surface/70 p-3 ring-1 ring-border">
          <input type="checkbox" checked={includeComments} onChange={(e) => setIncludeComments(e.target.checked)} className="mt-0.5 h-5 w-5 accent-cyan-400" />
          <span className="text-sm text-ink">Include open-ended feedback comments in this export</span>
        </label>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => exportPilot("json")}>Export pilot JSON</Button>
          <Button variant="secondary" onClick={() => exportPilot("csv")}>Export pilot CSV</Button>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card bg-surface/70 p-4 ring-1 ring-border">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-h3 text-ink">{value}</p>
    </div>
  );
}

function ParentFeedback({ parent, learner, existing, onNote }: {
  parent: ParentProfile; learner: LearnerProfile; existing: PilotFeedback | undefined; onNote: (m: string) => void;
}) {
  const app = useAppState();
  const [open, setOpen] = useState(false);
  const r = existing?.parentResponse;
  const [purpose, setPurpose] = useState<Rating | null>(r?.purposeClear ?? null);
  const [evidence, setEvidence] = useState<Rating | null>(r?.evidenceUseful ?? null);
  const [ownership, setOwnership] = useState<Rating | null>(r?.retainedOwnership ?? null);
  const [again, setAgain] = useState<YesMaybeNo | null>(r?.useAgain ?? null);
  const [concern, setConcern] = useState<MainConcern>(r?.mainConcern ?? "none");
  const [comment, setComment] = useState(r?.comment ?? "");

  const canSubmit = purpose && evidence && ownership && again;

  function save() {
    if (!canSubmit) return;
    const fb = buildParentFeedback({
      learnerId: learner.id, presentationBand: bandForAge(learner.age), supportLevel: learner.defaultSupportLevel,
      response: { purposeClear: purpose!, evidenceUseful: evidence!, retainedOwnership: ownership!, useAgain: again!, mainConcern: concern, comment },
    });
    if (fb) app.upsertPilotFeedback(fb);
    setOpen(false);
    onNote("Parent feedback saved.");
  }
  void parent;

  return (
    <section>
      <h2 className="text-h2 text-ink">Give pilot feedback</h2>
      <p className="mb-3 mt-0.5 text-sm text-ink-muted">Optional. Stays on this device and is tied to this learner only.</p>

      {existing && !open ? (
        <Card>
          <div className="flex items-center justify-between gap-2">
            <p className="text-ink">Feedback saved.</p>
            <Badge tone="neutral">{new Date(existing.updatedAt).toLocaleDateString()}</Badge>
          </div>
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>Update</Button>
            <Button variant="ghost" size="sm" onClick={() => { app.deletePilotFeedback(existing.id); onNote("Parent feedback deleted."); }}>Delete</Button>
          </div>
        </Card>
      ) : open ? (
        <Card>
          <div className="flex flex-col gap-5">
            <Rating5 label="Nova's purpose was clear" value={purpose} onChange={setPurpose} />
            <Rating5 label="The learning evidence was useful" value={evidence} onChange={setEvidence} />
            <Rating5 label="The learner appeared to retain ownership" value={ownership} onChange={setOwnership} />
            <ChoiceRow label="I would let the learner use Nova again" value={again} onChange={setAgain} options={[["yes", "Yes"], ["maybe", "Maybe"], ["no", "No"]]} />
            <SelectField label="Main concern" value={concern} options={MAIN_CONCERNS.map((c) => ({ value: c, label: c === "too-much-ai" ? "Too much AI help" : c.charAt(0).toUpperCase() + c.slice(1).replace(/-/g, " ") }))} onChange={(e) => setConcern(e.target.value as MainConcern)} />
            <label className="flex flex-col gap-1.5">
              <span className="font-display font-semibold text-ink">Comment (optional)</span>
              <textarea value={comment} maxLength={COMMENT_MAX} onChange={(e) => setComment(e.target.value)} rows={2}
                className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
              <span className="text-xs text-ink-faint">{comment.length}/{COMMENT_MAX}</span>
            </label>
            <div className="flex gap-3">
              <Button onClick={save} disabled={!canSubmit}>Save feedback</Button>
              <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            </div>
          </div>
        </Card>
      ) : (
        <Button variant="secondary" onClick={() => setOpen(true)}>Give pilot feedback</Button>
      )}
    </section>
  );
}

function Rating5({ label, value, onChange }: { label: string; value: Rating | null; onChange: (r: Rating) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 font-display font-semibold text-ink">{label}</legend>
      <div className="flex gap-2">
        {([1, 2, 3, 4, 5] as Rating[]).map((n) => (
          <OptionChip key={n} selected={value === n} onToggle={() => onChange(n)}><span aria-label={`${n} out of 5`}>{n}</span></OptionChip>
        ))}
      </div>
    </fieldset>
  );
}
function ChoiceRow<T extends string>({ label, value, onChange, options }: { label: string; value: T | null; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <fieldset>
      <legend className="mb-2 font-display font-semibold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => <OptionChip key={v} selected={value === v} onToggle={() => onChange(v)}>{l}</OptionChip>)}
      </div>
    </fieldset>
  );
}
