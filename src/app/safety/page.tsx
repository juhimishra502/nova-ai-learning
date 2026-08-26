"use client";

import { useState } from "react";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { OptionChip } from "@/components/setup/controls";
import { useAppState } from "@/lib/data/AppStateProvider";
import { bandForAge } from "@/lib/data/bands";
import { PRESENTATION_BANDS, type PresentationBand } from "@/lib/data/constants";
import { safetyContent } from "@/lib/safety/copy";

const BAND_LABEL: Record<PresentationBand, string> = {
  discovery: "Ages 12–13",
  studio: "Ages 14–15",
  "maker-lab": "Ages 16–18",
};

export default function SafetyPage() {
  const { state, hydrated } = useAppState();
  const learner = hydrated ? state.learners.find((l) => l.id === state.activeLearnerId) ?? null : null;
  const defaultBand = learner ? bandForAge(learner.age) : "discovery";
  const [band, setBand] = useState<PresentationBand>(defaultBand);
  const content = safetyContent(band);

  return (
    <PageContainer width="narrow">
      <PageHeader eyebrow="Safety" title={content.heading} subtitle="How to stay safe while learning with Nova." />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-ink-muted">Show wording for:</span>
        {PRESENTATION_BANDS.map((b) => (
          <OptionChip key={b} selected={band === b} onToggle={() => setBand(b)}>
            {BAND_LABEL[b]}
          </OptionChip>
        ))}
      </div>

      <Card>
        <ul className="flex flex-col gap-3">
          {content.points.map((p, i) => (
            <li key={i} className="flex gap-2 text-ink">
              <span aria-hidden className="text-cyan-300">•</span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </Card>

      <section aria-label="What you can do" className="mt-6">
        <h2 className="mb-2 text-h2 text-ink">What you can do</h2>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/learn/map">Return to learning</ButtonLink>
          <ButtonLink href="/home" variant="secondary">Exit the mission</ButtonLink>
          <ButtonLink href="/privacy" variant="secondary">Open Privacy</ButtonLink>
          <ButtonLink href="/settings/privacy" variant="secondary">Report a problem or manage data</ButtonLink>
        </div>
        <p className="mt-4 rounded-field bg-white/5 p-3 text-sm text-ink-muted ring-1 ring-border">
          If you are worried, ask a trusted adult for help. If someone is in immediate danger, contact a trusted adult
          and your local emergency services now. Nova does not provide emergency or crisis care.
        </p>
      </section>

      <Button variant="ghost" className="mt-6" onClick={() => setBand(defaultBand)}>
        Reset to my wording
      </Button>
    </PageContainer>
  );
}
