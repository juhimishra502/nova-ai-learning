"use client";

import { useState, type ReactNode } from "react";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { OptionChip } from "@/components/setup/controls";
import { useAppState } from "@/lib/data/AppStateProvider";
import { bandForAge } from "@/lib/data/bands";
import { buildCurriculumEvidence } from "@/lib/curriculum/evidence";
import { getMissionEntry } from "@/lib/curriculum/registry";
import { resolveSkin, INTEREST_SKIN_CONTENT } from "@/lib/curriculum/skins";
import { PrivacyNotice } from "@/components/security/PrivacyNotice";
import type { ConceptId, CurriculumEvidenceType, HintStep, InterestSkin } from "@/lib/curriculum/types";
import type { PresentationBand, SupportLevel } from "@/lib/data/constants";
import { SUPPORT_LEVELS } from "@/lib/data/constants";
import type { LearnerProfile } from "@/lib/data/types";

/** A shared, mutable mission model built up across steps. */
export type MissionModel = Record<string, unknown>;

export interface StepContext {
  model: MissionModel;
  patch: (partial: MissionModel) => void;
  band: PresentationBand;
  support: SupportLevel;
  skin: InterestSkin;
}

export interface MissionStep {
  key: string;
  /** Short label used in the progress map. */
  label: string;
  /** Learner-facing prompt/title for this step. */
  title: string;
  /** Evidence recorded when the learner advances past this step. */
  evidence?: { type: CurriculumEvidenceType; conceptId: ConceptId };
  /** True when this step is complete enough to advance. */
  isComplete: (model: MissionModel) => boolean;
  /** True when this step captures free learner text (shows the privacy notice). */
  freeText?: boolean;
  render: (ctx: StepContext) => ReactNode;
}

/** Band-driven visual density tokens (Part 14) — shared brand, different feel. */
function bandVisual(band: PresentationBand): { shell: string; prose: string; treatment: string } {
  switch (band) {
    case "discovery":
      return { shell: "space-y-6", prose: "text-lg leading-relaxed", treatment: "Expedition" };
    case "studio":
      return { shell: "space-y-5", prose: "text-base leading-relaxed", treatment: "Studio" };
    case "maker-lab":
      return { shell: "space-y-4", prose: "text-base leading-snug", treatment: "Lab" };
  }
}

export function LinearMission({
  learner,
  missionId,
  steps,
  initialModel = {},
  intro,
}: {
  learner: LearnerProfile;
  missionId: string;
  steps: MissionStep[];
  initialModel?: MissionModel;
  intro?: ReactNode;
}) {
  const app = useAppState();
  const entry = getMissionEntry(missionId)!;
  const band = bandForAge(learner.age);
  const visual = bandVisual(band);
  const [support, setSupport] = useState<SupportLevel>(learner.defaultSupportLevel);
  const skin = resolveSkin(learner.interests, entry.interestSkins);

  const [index, setIndex] = useState(0);
  const [model, setModel] = useState<MissionModel>(initialModel);
  const [done, setDone] = useState(false);
  const [revealed, setRevealed] = useState(support === "guided" ? 1 : 0);

  const step = steps[index];
  const canAdvance = step.isComplete(model);
  const isLast = index === steps.length - 1;
  const patch = (partial: MissionModel) => setModel((m) => ({ ...m, ...partial }));

  function recordFor(s: MissionStep) {
    if (!s.evidence) return;
    const ev = buildCurriculumEvidence({
      learnerId: learner.id,
      missionId,
      conceptId: s.evidence.conceptId,
      evidenceType: s.evidence.type,
      source: "mission-step",
    });
    if (ev) app.recordCurriculumEvidence(ev);
  }

  function advance() {
    if (!canAdvance) return;
    recordFor(step);
    if (isLast) {
      const completion = buildCurriculumEvidence({
        learnerId: learner.id,
        missionId,
        conceptId: entry.conceptIds[0],
        evidenceType: "mission_completed",
        source: "mission-completion",
      });
      if (completion) app.recordCurriculumEvidence(completion);
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
    setRevealed(support === "guided" ? 1 : 0);
  }

  if (done) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <span aria-hidden className="text-5xl">✅</span>
          <h1 className="mt-4 text-h1 text-ink">Mission complete</h1>
          <p className="mt-2 text-ink-muted">
            You finished {entry.presentationVariants[band].title}. Your decisions are saved as learning
            evidence — no scores, just what you did.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/learn/map">See your learning map</ButtonLink>
            <ButtonLink href="/home" variant="ghost">Return home</ButtonLink>
          </div>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer width="narrow">
      <PageHeader
        eyebrow={`${visual.treatment} · ${entry.presentationVariants[band].title}`}
        title={step.title}
        subtitle={index === 0 ? entry.presentationVariants[band].framing : undefined}
      />

      <ol className="mb-5 flex flex-wrap items-center gap-2" aria-label="Mission progress">
        {steps.map((s, i) => (
          <li key={s.key}>
            <span
              className={`inline-flex items-center gap-1 rounded-pill px-3 py-1 text-xs ring-1 ${
                i < index
                  ? "bg-success/15 text-success ring-success/30"
                  : i === index
                    ? "bg-cyan-400/15 text-cyan-300 ring-cyan-400/30"
                    : "bg-white/5 text-ink-faint ring-border"
              }`}
            >
              <span aria-hidden>{i < index ? "✓" : i + 1}</span>
              {band !== "maker-lab" ? <span>{s.label}</span> : null}
            </span>
          </li>
        ))}
      </ol>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-ink-muted">Support:</span>
        {SUPPORT_LEVELS.map((lvl) => (
          <OptionChip key={lvl} selected={support === lvl} onToggle={() => setSupport(lvl)}>
            {lvl[0].toUpperCase() + lvl.slice(1)}
          </OptionChip>
        ))}
      </div>

      {intro && index === 0 ? <div className="mb-4">{intro}</div> : null}

      <Card>
        <div className={visual.shell}>
          <div className={visual.prose}>{step.render({ model, patch, band, support, skin })}</div>
          {step.freeText ? (
            <PrivacyNotice
              text={Object.values(model)
                .filter((v): v is string => typeof v === "string")
                .join(" ")}
            />
          ) : null}
        </div>
      </Card>

      <HintLadder
        ladder={entry.hintLadder}
        revealed={revealed}
        support={support}
        onReveal={() => setRevealed((r) => Math.min(r + 1, entry.hintLadder.length))}
      />

      <div className="mt-6 flex items-center justify-between gap-3">
        <Button variant="secondary" onClick={() => setIndex((i) => Math.max(0, i - 1))} disabled={index === 0} leadingIcon="←">
          Back
        </Button>
        <Button onClick={advance} disabled={!canAdvance} trailingIcon="→">
          {isLast ? "Finish & save" : "Continue"}
        </Button>
      </div>

      <p className="mt-3 text-center text-xs text-ink-faint">
        Theme: {INTEREST_SKIN_CONTENT[skin].label}. This changes the setting and examples only — not what you learn.
      </p>
    </PageContainer>
  );
}

function HintLadder({
  ladder,
  revealed,
  support,
  onReveal,
}: {
  ladder: HintStep[];
  revealed: number;
  support: SupportLevel;
  onReveal: () => void;
}) {
  const shown = ladder.slice(0, revealed);
  const more = revealed < ladder.length;
  return (
    <section className="mt-4" aria-label="Hints">
      {shown.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {shown.map((h, i) => (
            <li key={i} className="rounded-field bg-space-900/50 p-3 text-sm text-ink-muted ring-1 ring-border">
              <Badge tone="neutral">{h.kind}</Badge>
              <span className="ml-2 text-ink">{h.text}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {more ? (
        <Button variant="ghost" size="sm" className="mt-2" onClick={onReveal}>
          {revealed === 0 ? "I'd like a hint" : "Show a bigger hint"}
        </Button>
      ) : (
        <p className="mt-2 text-xs text-ink-faint">
          {support === "challenge" ? "Challenge mode: fewer automatic hints." : "That's the last hint — the decision is yours."}
        </p>
      )}
    </section>
  );
}
