"use client";

import { useState } from "react";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { useAppState } from "@/lib/data/AppStateProvider";
import { buildLearnerExport, exportFilename } from "@/lib/parent/export";
import { FEATURE_STATUS } from "@/lib/version";
import type { LearnerProfile } from "@/lib/data/types";

function download(name: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function PrivacySettingsPage() {
  const app = useAppState();
  const { state, hydrated } = useAppState();
  const [note, setNote] = useState<string | null>(null);

  if (!hydrated) {
    return (
      <PageContainer>
        <div role="status" className="py-24 text-center text-ink-muted">Loading privacy settings…</div>
      </PageContainer>
    );
  }
  const learner = state.learners.find((l) => l.id === state.activeLearnerId) ?? null;
  const flash = (m: string) => {
    setNote(m);
    window.setTimeout(() => setNote(null), 3000);
  };

  const parent = learner ? state.parents.find((p) => p.learnerIds?.includes(learner.id)) ?? state.parents[0] ?? null : null;

  function exportData() {
    if (!learner || !parent) {
      flash("No parent profile linked, so export is unavailable here. Use Parent Mode.");
      return;
    }
    const data = buildLearnerExport(state, parent, learner);
    if (!data) {
      flash("Export unavailable for this learner.");
      return;
    }
    download(exportFilename(learner), "application/json", JSON.stringify(data, null, 2));
    flash("Learner data exported (JSON). It excludes the Parent PIN and any secrets.");
  }

  function resetPreferences() {
    if (!learner) return;
    const l = learner as LearnerProfile;
    app.updateLearner(l.id, {
      interests: [],
      accessibility: { ...l.accessibility, reducedReadingDensity: false, visualInstructions: false },
      preferences: { ...l.preferences, readingSupport: false },
    });
    flash("Preferences reset.");
  }
  function resetRecommendations() {
    if (!learner) return;
    app.setLearnerGoal({ learnerId: learner.id, conceptId: null, label: "No goal", updatedAt: new Date().toISOString() });
    flash("Recommendations reset.");
  }

  const stored = learner
    ? {
        creations: state.artifacts.filter((a) => a.learnerId === learner.id).length,
        evidence: state.curriculumEvidence.filter((e) => e.learnerId === learner.id).length,
        feedback: state.pilotFeedback.filter((f) => f.learnerId === learner.id).length,
      }
    : null;

  return (
    <PageContainer width="narrow">
      <PageHeader eyebrow="Privacy settings" title="Your data on this device" />

      {note ? (
        <p role="status" className="mb-4 rounded-field bg-success/12 p-3 font-semibold text-success ring-1 ring-success/30">{note}</p>
      ) : null}

      <Card className="mb-4">
        <h2 className="font-display text-h3 text-ink">What Nova stores, and where</h2>
        <ul className="mt-2 list-disc pl-5 text-ink-muted">
          <li>Profiles, preferences, creations, learning evidence, and optional feedback are stored in <strong>this browser&apos;s local storage</strong>.</li>
          <li><strong>Local storage keeps data in this browser. It is not encrypted account storage</strong>, and it does not protect data from another person using the same browser profile.</li>
          <li>Cloud storage is <Badge tone="neutral">{FEATURE_STATUS.cloud}</Badge> and unverified.</li>
          <li>Live AI is <Badge tone="neutral">{FEATURE_STATUS.liveAi}</Badge>. No text is sent to any AI model.</li>
          <li>External analytics is <Badge tone="neutral">{FEATURE_STATUS.externalAnalytics}</Badge>. Nothing leaves this device.</li>
          <li>Parent Mode (PIN-gated) can view a learner&apos;s activity summary, export data, and delete data.</li>
        </ul>
      </Card>

      {stored ? (
        <Card className="mb-4">
          <h2 className="font-display text-h3 text-ink">Stored for {learner!.displayName}</h2>
          <p className="mt-1 text-sm text-ink-muted">
            {stored.creations} creation(s) · {stored.evidence} learning-evidence event(s) · {stored.feedback} feedback record(s).
          </p>
        </Card>
      ) : null}

      <Card className="mb-4">
        <h2 className="font-display text-h3 text-ink">Controls</h2>
        <div className="mt-3 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={exportData} disabled={!learner}>Export learner data (JSON)</Button>
          <Button variant="secondary" onClick={resetPreferences} disabled={!learner}>Reset preferences</Button>
          <Button variant="secondary" onClick={resetRecommendations} disabled={!learner}>Reset recommendations</Button>
        </div>
        <p className="mt-4 text-sm text-ink-muted">
          Deleting a learner and deleting all Nova data are destructive and require Parent Mode confirmation:
        </p>
        <div className="mt-2 flex flex-wrap gap-3">
          <ButtonLink href="/parent" variant="secondary">Delete one learner (Parent Mode)</ButtonLink>
          <ButtonLink href="/parent/pilot-tools" variant="danger">Delete all Nova data (Parent Mode)</ButtonLink>
        </div>
      </Card>

      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/privacy" variant="ghost">Full privacy explanation</ButtonLink>
        <ButtonLink href="/safety" variant="ghost">Safety</ButtonLink>
        <ButtonLink href="/about" variant="ghost">About</ButtonLink>
      </div>
    </PageContainer>
  );
}
