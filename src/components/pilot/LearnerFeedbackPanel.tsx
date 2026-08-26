"use client";

import { useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { OptionChip } from "@/components/setup/controls";
import { useAppState } from "@/lib/data/AppStateProvider";
import { buildLearnerFeedback } from "@/lib/pilot/feedback";
import { COMMENT_MAX, type HelpAmount, type Rating, type ThinkingEffort, type YesMaybeNo } from "@/lib/pilot/types";
import { PrivacyNotice } from "@/components/security/PrivacyNotice";
import type { PresentationBand, SupportLevel } from "@/lib/data/constants";

/**
 * Optional, skippable pilot feedback shown AFTER a creation is saved. It never
 * affects the learner's level or recommendations, and stays on this device.
 * Copy adapts to the presentation band.
 */
export function LearnerFeedbackPanel({
  learnerId,
  missionId,
  creationId,
  band,
  supportLevel,
}: {
  learnerId: string;
  missionId: string;
  creationId: string;
  band: PresentationBand;
  supportLevel: SupportLevel;
}) {
  const { upsertPilotFeedback } = useAppState();
  const [done, setDone] = useState(false);
  const [why, setWhy] = useState(false);
  const [enjoyment, setEnjoyment] = useState<Rating | null>(null);
  const [clarity, setClarity] = useState<Rating | null>(null);
  const [mine, setMine] = useState<Rating | null>(null);
  const [help, setHelp] = useState<HelpAmount | null>(null);
  const [effort, setEffort] = useState<ThinkingEffort | null>(null);
  const [again, setAgain] = useState<YesMaybeNo | null>(null);
  const [comment, setComment] = useState("");

  if (done) {
    return (
      <Card tone="cyan" className="text-center">
        <p className="font-display text-h3 text-ink">Thanks for the feedback! 🙌</p>
        <p className="mt-1 text-sm text-ink-muted">It stays on this device and doesn&apos;t change your level.</p>
      </Card>
    );
  }

  const intro =
    band === "discovery"
      ? "How was that? Your answers help make Nova better. There are no wrong answers, and this won't change your level."
      : band === "studio"
        ? "Quick optional feedback — it helps improve Nova and won't change your recommendations."
        : "Optional pilot feedback. It doesn't affect your level or recommendations.";

  const canSubmit = enjoyment && clarity && mine && help && effort && again;

  function submit() {
    if (!canSubmit) return;
    const fb = buildLearnerFeedback({
      learnerId, missionId, creationId, presentationBand: band, supportLevel,
      response: { enjoyment: enjoyment!, clearInstructions: clarity!, feltLikeMine: mine!, helpAmount: help!, thinkingEffort: effort!, wouldContinue: again!, comment },
    });
    if (fb) upsertPilotFeedback(fb);
    setDone(true);
  }

  return (
    <Card>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-h2 text-ink">A quick question (optional)</h2>
        <Badge tone="neutral">Optional</Badge>
      </div>
      <p className="mt-1 text-ink-muted">{intro}</p>

      <div className="mt-5 flex flex-col gap-5">
        <RatingRow label="How much did you enjoy this?" value={enjoyment} onChange={setEnjoyment} lowLabel="Not much" highLabel="Loved it" />
        <RatingRow label="The instructions were clear" value={clarity} onChange={setClarity} lowLabel="Not clear" highLabel="Very clear" />
        <RatingRow label="This felt like MY creation" value={mine} onChange={setMine} lowLabel="Not really" highLabel="Definitely" />
        <ChoiceRow label="Nova's help was…" value={help} onChange={setHelp} options={[["too-little", "Too little"], ["about-right", "About right"], ["too-much", "Too much"]]} />
        <ChoiceRow label="The thinking was…" value={effort} onChange={setEffort} options={[["too-light", "Too light"], ["about-right", "About right"], ["too-much", "Too much"]]} />
        <ChoiceRow label="Want to try another mission?" value={again} onChange={setAgain} options={[["yes", "Yes"], ["maybe", "Maybe"], ["no", "No"]]} />
        <label className="flex flex-col gap-1.5">
          <span className="font-display font-semibold text-ink">Anything else? (optional)</span>
          <textarea value={comment} maxLength={COMMENT_MAX} onChange={(e) => setComment(e.target.value)} rows={2}
            className="w-full rounded-field bg-space-900/70 p-3 text-base text-ink ring-1 ring-border focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400" />
          <span className="text-xs text-ink-faint">{comment.length}/{COMMENT_MAX}</span>
          <PrivacyNotice text={comment} />
        </label>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button onClick={submit} disabled={!canSubmit}>Send feedback</Button>
        <Button variant="ghost" onClick={() => setDone(true)}>Skip</Button>
        <button type="button" onClick={() => setWhy((w) => !w)} className="text-sm text-cyan-300 underline underline-offset-4">
          Why are we asking?
        </button>
      </div>

      {why ? (
        <div className="mt-4 rounded-field bg-space-900/50 p-4 text-sm text-ink-muted ring-1 ring-border">
          <ul className="list-disc pl-5">
            <li>Feedback is optional — you can skip it.</li>
            <li>There is no correct answer.</li>
            <li>It stays on this device.</li>
            <li>It does not change your level or recommendations.</li>
            <li>A parent can export or delete it.</li>
          </ul>
        </div>
      ) : null}
    </Card>
  );
}

function RatingRow({ label, value, onChange, lowLabel, highLabel }: {
  label: string; value: Rating | null; onChange: (r: Rating) => void; lowLabel: string; highLabel: string;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-display font-semibold text-ink">{label}</legend>
      <div className="flex items-center gap-2">
        {([1, 2, 3, 4, 5] as Rating[]).map((n) => (
          <OptionChip key={n} selected={value === n} onToggle={() => onChange(n)}>
            <span aria-label={`${n} out of 5`}>{n}</span>
          </OptionChip>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-ink-faint">
        <span>{lowLabel}</span><span>{highLabel}</span>
      </div>
    </fieldset>
  );
}

function ChoiceRow<T extends string>({ label, value, onChange, options }: {
  label: string; value: T | null; onChange: (v: T) => void; options: [T, string][];
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-display font-semibold text-ink">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, l]) => (
          <OptionChip key={v} selected={value === v} onToggle={() => onChange(v)}>{l}</OptionChip>
        ))}
      </div>
    </fieldset>
  );
}
