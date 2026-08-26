"use client";

import { useState } from "react";
import { PageContainer } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { Modal } from "@/components/ui/Modal";
import { OptionChip, ChoiceCard, ToggleRow } from "@/components/setup/controls";
import { PilotSection } from "@/components/parent/PilotSection";
import { useAppState } from "@/lib/data/AppStateProvider";
import {
  buildParentDashboard,
  linkedLearners,
  type ParentDateRange,
} from "@/lib/parent/dashboard";
import { buildLearnerExport, exportFilename } from "@/lib/parent/export";
import { verifyPin, hashPin, isValidPinFormat } from "@/lib/data/pin";
import {
  DAILY_GOAL_OPTIONS,
  LEARNING_DOMAINS,
  SUPPORT_LEVELS,
  type LearningDomain,
  type SupportLevel,
} from "@/lib/data/constants";
import type { AccessibilityPreferences, LearnerProfile, ParentProfile } from "@/lib/data/types";

const RANGES: { value: ParentDateRange; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "all", label: "All time" },
];

const SAFEGUARDS = [
  "Learner idea before AI",
  "Commitment before AI output",
  "Comparison with AI",
  "Learner judgment",
  "Testing",
  "Reflection",
  "Learner and AI contribution separation",
];

export function ParentDashboard({
  parent,
  onLock,
}: {
  parent: ParentProfile;
  onLock: () => void;
}) {
  const app = useAppState();
  const learners = linkedLearners(parent, app.state.learners);
  const [selectedId, setSelectedId] = useState<string | null>(learners[0]?.id ?? null);
  const [range, setRange] = useState<ParentDateRange>("7d");
  const [note, setNote] = useState<string | null>(null);
  const [pinOpen, setPinOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const learner = learners.find((l) => l.id === selectedId) ?? null;

  // Pure + cheap; recomputed each render from current state.
  const dashboard = learner
    ? buildParentDashboard({
        parent,
        learner,
        evidence: app.state.evidence,
        domainProgress: app.state.domainProgress,
        sessions: app.state.sessions,
        completedActivities: app.state.completedActivities,
        artifacts: app.state.artifacts,
        range,
      })
    : null;

  function flash(msg: string) {
    setNote(msg);
    window.setTimeout(() => setNote(null), 4000);
  }

  function exportLearner() {
    if (!learner) return;
    const data = buildLearnerExport(app.state, parent, learner);
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFilename(learner);
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    flash("Exported learner data as JSON.");
  }

  return (
    <PageContainer>
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-2xl">🛡️</span>
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-ink-muted">Parent Mode</p>
            <p className="font-display text-h3 text-ink">{parent.displayName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ButtonLink href="/home" variant="ghost" size="sm">Learner home</ButtonLink>
          <Button variant="secondary" size="sm" onClick={onLock}>🔒 Lock Parent Mode</Button>
        </div>
      </header>

      {note ? (
        <p role="status" className="mb-4 rounded-field bg-success/12 p-3 font-semibold text-success ring-1 ring-success/30">{note}</p>
      ) : null}

      {learners.length === 0 || !learner || !dashboard ? (
        <Card className="text-center">
          <span aria-hidden="true" className="text-5xl">🌱</span>
          <h1 className="mt-4 text-h1 text-ink">No linked learners yet</h1>
          <p className="mt-3 text-ink-muted">
            When you set up a learner for this profile, their activity will appear here.
          </p>
          <div className="mt-6"><ButtonLink href="/setup/learner" variant="secondary">Create a learner profile</ButtonLink></div>
        </Card>
      ) : (
        <div className="flex flex-col gap-8">
          {/* Learner switcher + range */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              {learners.length > 1 ? (
                <div>
                  <p className="mb-1 text-sm text-ink-muted">Learner</p>
                  <div className="flex flex-wrap gap-2">
                    {learners.map((l) => (
                      <OptionChip key={l.id} selected={l.id === selectedId} onToggle={() => setSelectedId(l.id)}>
                        {l.displayName}
                      </OptionChip>
                    ))}
                  </div>
                </div>
              ) : (
                <h1 className="text-h1 text-ink">{learner.displayName}</h1>
              )}
            </div>
            <div>
              <label className="mb-1 block text-sm text-ink-muted" htmlFor="range">Date range</label>
              <div className="flex gap-2" id="range">
                {RANGES.map((r) => (
                  <OptionChip key={r.value} selected={range === r.value} onToggle={() => setRange(r.value)}>{r.label}</OptionChip>
                ))}
              </div>
            </div>
          </div>

          {/* Overview */}
          <section aria-label="Overview">
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <StatTile label="Current streak" value={`${dashboard.currentStreak} ${dashboard.currentStreak === 1 ? "day" : "days"}`} />
              <StatTile label="Active learning days" value={String(dashboard.activeDays)} />
              <StatTile label="Completed activities" value={String(dashboard.completedActivities)} />
              <StatTile label="Creations" value={String(dashboard.completedCreations)} />
              <StatTile label="Active projects" value={String(dashboard.activeProjects)} />
            </div>
            <p className="mt-3 text-sm text-ink-muted">
              Daily goal (a target the learner chose): <strong className="text-ink">{dashboard.preferences.dailyGoalMinutes} min/day</strong>.
              Nova has no timer, so this is a selected target — not measured usage.
            </p>
          </section>

          {/* Observable learning moments */}
          <Section title="Observable learning moments" subtitle="Plain-language counts of what Nova observed — never scores.">
            {dashboard.learningMoments.length > 0 ? (
              <ul className="grid gap-2 sm:grid-cols-2">
                {dashboard.learningMoments.map((m) => (
                  <li key={m.type} className="rounded-field bg-surface/70 p-3 text-ink ring-1 ring-border">
                    {m.text} <strong>{m.count}</strong> {m.count === 1 ? "time" : "times"}.
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-muted">Nothing observed in this date range yet.</p>
            )}
          </Section>

          {/* Thinking Powers */}
          <Section title="Thinking Powers" subtitle="Observable thinking habits. No percentages, ranks, or comparisons.">
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dashboard.thinkingPowers.map((p) => (
                <li key={p.id}>
                  <Card>
                    <div className="flex items-center justify-between">
                      <h3 className="font-display font-semibold text-ink">{p.label}</h3>
                      <Badge tone={p.count > 0 ? "cyan" : "neutral"}>
                        {p.count > 0 ? `Observed ${p.count}×` : "Not observed yet"}
                      </Badge>
                    </div>
                    <p className="mt-2 text-sm text-ink-muted">
                      {p.count > 0 ? p.explanation : "Not observed in Nova yet."}
                    </p>
                    {p.count > 0 && p.lastObservedAt ? (
                      <p className="mt-1 text-xs text-ink-faint">Most recent: {new Date(p.lastObservedAt).toLocaleDateString()}</p>
                    ) : null}
                    <p className="mt-2 text-xs text-ink-faint">e.g. {p.examples.join("; ")}</p>
                  </Card>
                </li>
              ))}
            </ul>
          </Section>

          {/* Domains */}
          <Section title="Learning domains practised" subtitle="Activity counts — not subject grades or accreditation.">
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {dashboard.domains.map((d) => (
                <li key={d.domain} className="flex items-center justify-between rounded-field bg-surface/70 p-3 text-sm ring-1 ring-border">
                  <span className="text-ink">{d.label}</span>
                  <span className="tabular-nums text-ink-muted">{d.count} {d.count === 1 ? "activity" : "activities"}</span>
                </li>
              ))}
            </ul>
          </Section>

          {/* Recent creations */}
          <Section title="Recent creations">
            {dashboard.recentCreations.length > 0 ? (
              <ul className="grid gap-3 sm:grid-cols-2">
                {dashboard.recentCreations.map((c) => (
                  <li key={c.id}>
                    <Card>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display font-semibold text-ink">{c.title}</h3>
                        <Badge tone="neutral">{c.type === "creature" ? "Creature" : c.type === "poster" ? "Poster" : "Creation"}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-ink-faint">{new Date(c.createdAt).toLocaleDateString()}</p>
                      <p className="mt-2 text-sm text-ink-muted"><strong className="text-ink">Learner:</strong> {c.learnerContribution}</p>
                      <p className="mt-1 text-sm text-ink-muted"><strong className="text-ink">AI / simulator:</strong> {c.aiContribution}</p>
                      <p className="mt-1 text-sm text-ink-muted"><strong className="text-ink">Main change:</strong> {c.learnerChange}</p>
                      {c.thinkingPowers.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {c.thinkingPowers.map((t) => <Badge key={t} tone="cyan">{t}</Badge>)}
                        </div>
                      ) : null}
                      {c.reflectionPrivate ? (
                        <p className="mt-2 text-sm italic text-ink-faint">Detailed reflection is private to the learner.</p>
                      ) : c.finalExplanation ? (
                        <p className="mt-2 text-sm text-ink-muted"><strong className="text-ink">Reflection:</strong> {c.finalExplanation}</p>
                      ) : null}
                    </Card>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-muted">No creations yet.</p>
            )}
          </Section>

          {/* Conversation starters */}
          <Section title="Conversation starters" subtitle="Gentle prompts based on what Nova observed.">
            <ul className="flex flex-col gap-2">
              {dashboard.conversationStarters.map((s) => (
                <li key={s} className="flex items-start gap-2 rounded-field bg-surface/70 p-3 text-ink ring-1 ring-border">
                  <span aria-hidden="true" className="text-cyan-300">💬</span> {s}
                </li>
              ))}
            </ul>
          </Section>

          {/* Timeline */}
          <Section title="Activity timeline">
            {dashboard.timeline.length > 0 ? (
              <ol className="flex flex-col gap-4">
                {dashboard.timeline.map((day) => (
                  <li key={day.date}>
                    <p className="font-display font-semibold text-ink">{new Date(day.date).toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</p>
                    <ul className="mt-1 flex flex-col gap-1 border-l-2 border-border pl-4">
                      {day.events.map((e, i) => (
                        <li key={i} className="text-sm text-ink-muted">{e.label}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-ink-muted">No activity in this date range.</p>
            )}
          </Section>

          {/* Settings / learner controls */}
          <LearnerControls learner={learner} onChange={() => flash("Setting saved.")} />

          {/* Pilot signals, parent feedback, and pseudonymized research export */}
          <PilotSection parent={parent} learner={learner} onNote={flash} />

          {/* Think-first safeguards (read-only) */}
          <Section title="Think-first safeguards" subtitle="Always on. These protect learner ownership and reasoning.">
            <ul className="grid gap-2 sm:grid-cols-2">
              {SAFEGUARDS.map((s) => (
                <li key={s} className="flex items-center justify-between rounded-field bg-surface/70 p-3 text-sm ring-1 ring-border">
                  <span className="text-ink">{s}</span>
                  <Badge tone="success">On</Badge>
                </li>
              ))}
            </ul>
          </Section>

          {/* Sharing status */}
          <Section title="Sharing" subtitle="Nova keeps everything on this device.">
            <ul className="grid gap-2 sm:grid-cols-3">
              <li className="flex items-center justify-between rounded-field bg-surface/70 p-3 text-sm ring-1 ring-border"><span className="text-ink">Public sharing</span><Badge tone="neutral">Off</Badge></li>
              <li className="flex items-center justify-between rounded-field bg-surface/70 p-3 text-sm ring-1 ring-border"><span className="text-ink">External sharing</span><Badge tone="neutral">Not available</Badge></li>
              <li className="flex items-center justify-between rounded-field bg-surface/70 p-3 text-sm ring-1 ring-border"><span className="text-ink">Public learner profile</span><Badge tone="neutral">Not available</Badge></li>
            </ul>
          </Section>

          {/* Privacy & data controls */}
          <Section title="Privacy & data" subtitle="Local-only controls.">
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" onClick={() => setPinOpen(true)}>Change Parent PIN</Button>
              <Button variant="secondary" onClick={exportLearner}>Export {learner.displayName}&apos;s data (JSON)</Button>
              <Button variant="secondary" onClick={() => setResetOpen(true)}>Reset demo data</Button>
              <Button variant="danger" onClick={() => setDeleteOpen(true)}>Delete {learner.displayName}&apos;s data</Button>
            </div>
            <p className="mt-3 text-xs text-ink-faint">
              Reset Demo Data replaces local data with fictional examples. Delete Learner removes one learner. These are different actions.
            </p>
          </Section>
        </div>
      )}

      {pinOpen ? <ChangePinModal parent={parent} onClose={() => setPinOpen(false)} onDone={() => { setPinOpen(false); flash("Parent PIN updated."); }} /> : null}
      {deleteOpen && learner ? <DeleteLearnerModal parent={parent} learner={learner} onClose={() => setDeleteOpen(false)} onDone={() => { setDeleteOpen(false); setSelectedId(null); flash("Learner data deleted."); }} /> : null}
      {resetOpen ? (
        <Modal open onClose={() => setResetOpen(false)} title="Reset demo data" description="Each option REPLACES all local data with fictional examples. This is different from Delete Learner (which removes one learner)."
          footer={<Button variant="ghost" onClick={() => setResetOpen(false)}>Cancel</Button>}>
          <div className="flex flex-col gap-3">
            <Button variant="secondary" block onClick={() => { app.resetDemoData(); setResetOpen(false); onLock(); }}>
              Reset to a fresh demo (no completed missions)
            </Button>
            <Button variant="secondary" block onClick={() => { app.resetShowcaseData(); setResetOpen(false); onLock(); }}>
              Reset to a completed showcase
            </Button>
            <Button variant="danger" block onClick={() => { app.leaveDemo(); setResetOpen(false); onLock(); }}>
              Leave demo &amp; start real setup
            </Button>
          </div>
        </Modal>
      ) : null}
    </PageContainer>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card bg-surface/70 p-4 ring-1 ring-border">
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-1 font-display text-h2 text-ink">{value}</p>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-h2 text-ink">{title}</h2>
      {subtitle ? <p className="mb-3 mt-0.5 text-sm text-ink-muted">{subtitle}</p> : <div className="mb-3" />}
      {children}
    </section>
  );
}

function LearnerControls({ learner, onChange }: { learner: LearnerProfile; onChange: () => void }) {
  const app = useAppState();
  function setAccessibility(key: keyof AccessibilityPreferences, on: boolean) {
    app.updateLearner(learner.id, { accessibility: { ...learner.accessibility, [key]: on } });
    onChange();
  }
  function setSupport(level: SupportLevel) {
    const selected = LEARNING_DOMAINS.reduce((a, d) => { a[d] = level; return a; }, {} as Partial<Record<LearningDomain, SupportLevel>>);
    app.updateLearner(learner.id, { defaultSupportLevel: level, selectedSupportLevels: selected });
    onChange();
  }
  const acc = learner.accessibility;
  const A11Y: { key: keyof AccessibilityPreferences; label: string }[] = [
    { key: "largerText", label: "Larger text" },
    { key: "reducedMotion", label: "Reduced motion" },
    { key: "highContrast", label: "Higher contrast" },
    { key: "visualInstructions", label: "Visual instructions" },
    { key: "reducedReadingDensity", label: "Reduced reading density" },
    { key: "captions", label: "Captions" },
    { key: "extendedTime", label: "Extended time" },
    { key: "privateFeedback", label: "Private feedback" },
  ];
  return (
    <Section title="Settings" subtitle="Support changes guidance, not conceptual ability. Accessibility changes presentation, not learning objectives. Please discuss changes with the learner — they can change these too.">
      <div className="flex flex-col gap-6">
        <div>
          <p className="mb-2 font-display font-semibold text-ink">Daily goal (target)</p>
          <div className="flex flex-wrap gap-2">
            {DAILY_GOAL_OPTIONS.map((m) => (
              <OptionChip key={m} selected={learner.preferences.dailyGoalMinutes === m} onToggle={() => { app.updateLearner(learner.id, { preferences: { ...learner.preferences, dailyGoalMinutes: m } }); onChange(); }}>{m} min</OptionChip>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 font-display font-semibold text-ink">Default support level</p>
          <div className="grid gap-2 sm:grid-cols-3">
            {SUPPORT_LEVELS.map((s) => (
              <ChoiceCard key={s} name="parent-support" value={s} checked={learner.defaultSupportLevel === s} onSelect={(v) => setSupport(v as SupportLevel)} title={s[0].toUpperCase() + s.slice(1)} />
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 font-display font-semibold text-ink">Accessibility & presentation</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {A11Y.map((a) => (
              <ToggleRow key={a.key} checked={acc[a.key]} onChange={(on) => setAccessibility(a.key, on)} label={a.label} />
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}

function ChangePinModal({ parent, onClose, onDone }: { parent: ParentProfile; onClose: () => void; onDone: () => void }) {
  const app = useAppState();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(null);
    if (!isValidPinFormat(next) || next !== confirm) { setError("New PIN must be 4 digits and match."); return; }
    if (!parent.pinHash || !parent.pinSalt) { setError("No current PIN is set."); return; }
    setBusy(true);
    try {
      const ok = await verifyPin(current, { hash: parent.pinHash, salt: parent.pinSalt });
      if (!ok) { setError("That current PIN didn't match."); setCurrent(""); return; }
      const cred = await hashPin(next);
      app.updateParent(parent.id, { pinHash: cred.hash, pinSalt: cred.salt });
      setCurrent(""); setNext(""); setConfirm("");
      onDone();
    } finally { setBusy(false); }
  }

  return (
    <Modal open onClose={onClose} title="Change Parent PIN" description="Verify your current PIN, then set a new 4-digit PIN. Parent Mode stays unlocked."
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={() => void submit()} disabled={busy}>Update PIN</Button></>}>
      <div className="flex flex-col gap-4">
        <TextField label="Current PIN" type="password" inputMode="numeric" maxLength={4} value={current} onChange={(e) => setCurrent(e.target.value.replace(/\D/g, "").slice(0, 4))} />
        <TextField label="New PIN" type="password" inputMode="numeric" maxLength={4} value={next} onChange={(e) => setNext(e.target.value.replace(/\D/g, "").slice(0, 4))} />
        <TextField label="Confirm new PIN" type="password" inputMode="numeric" maxLength={4} value={confirm} onChange={(e) => setConfirm(e.target.value.replace(/\D/g, "").slice(0, 4))} />
        {error ? <p role="alert" className="text-sm font-semibold text-danger">{error}</p> : null}
      </div>
    </Modal>
  );
}

function DeleteLearnerModal({ parent, learner, onClose, onDone }: { parent: ParentProfile; learner: LearnerProfile; onClose: () => void; onDone: () => void }) {
  const app = useAppState();
  const [typedName, setTypedName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const nameMatches = typedName.trim() === learner.displayName;

  async function proceed() {
    setError(null);
    if (!nameMatches) { setError("Type the learner's exact display name to continue."); return; }
    if (!parent.pinHash || !parent.pinSalt) { setError("No PIN is set."); return; }
    setBusy(true);
    try {
      const ok = await verifyPin(pin, { hash: parent.pinHash, salt: parent.pinSalt });
      if (!ok) { setError("That PIN didn't match."); setPin(""); return; }
      setConfirming(true);
    } finally { setBusy(false); }
  }

  function doDelete() {
    app.deleteLearner(learner.id);
    // Clear an in-progress setup draft that references this learner.
    try {
      const key = "nova.setupdraft.v1";
      const raw = window.localStorage.getItem(key);
      if (raw && JSON.parse(raw)?.createdLearnerId === learner.id) window.localStorage.removeItem(key);
    } catch { /* ignore */ }
    onDone();
  }

  return (
    <Modal open onClose={onClose} title={`Delete ${learner.displayName}'s data`} description="This permanently removes this learner and all of their data on this device. It cannot be undone."
      footer={confirming
        ? <><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" onClick={doDelete}>Permanently delete</Button></>
        : <><Button variant="ghost" onClick={onClose}>Cancel</Button><Button variant="danger" onClick={() => void proceed()} disabled={busy || !nameMatches}>Continue</Button></>}>
      {confirming ? (
        <p className="text-ink">Are you sure? This removes {learner.displayName}&apos;s profile, evidence, sessions, activities, and creations. Other learners are kept.</p>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="text-ink-muted">This deletes only <strong className="text-ink">{learner.displayName}</strong>. Other learners and your parent profile are kept.</p>
          <TextField label={`Type "${learner.displayName}" to confirm`} value={typedName} onChange={(e) => setTypedName(e.target.value)} />
          <TextField label="Your Parent PIN" type="password" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} />
          {error ? <p role="alert" className="text-sm font-semibold text-danger">{error}</p> : null}
        </div>
      )}
    </Modal>
  );
}
