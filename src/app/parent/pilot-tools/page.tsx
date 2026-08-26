"use client";

import { useState } from "react";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { SelectField } from "@/components/ui/SelectField";
import { useAppState } from "@/lib/data/AppStateProvider";
import { ParentGuard } from "@/components/parent/ParentGuard";
import { verifyPin } from "@/lib/data/pin";
import { APP_VERSION, RELEASE_TYPE, STORAGE_SCHEMA_VERSION } from "@/lib/version";
import { buildBackup, parseBackup, backupPreview, restoreWithRollback, deleteAllNovaData, type BackupPreview } from "@/lib/backup/backup";
import { initialAppState } from "@/lib/data/schema";
import type { ParentProfile } from "@/lib/data/types";

function download(name: string, mime: string, content: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

/** Reauth prompt: verifies the parent PIN before a destructive action. */
function Reauth({ parent, onOk, label }: { parent: ParentProfile; onOk: () => void; label: string }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit() {
    if (!parent.pinHash || !parent.pinSalt) { setErr("No PIN is set."); return; }
    setBusy(true);
    const ok = await verifyPin(pin, { hash: parent.pinHash, salt: parent.pinSalt });
    setBusy(false);
    if (ok) { setErr(null); onOk(); } else setErr("Incorrect PIN.");
  }
  return (
    <div className="mt-3 flex flex-col gap-2">
      <TextField label={label} type="password" inputMode="numeric" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value)} error={err ?? undefined} autoComplete="off" />
      <Button size="sm" onClick={submit} disabled={busy}>{busy ? "Checking…" : "Confirm PIN"}</Button>
    </div>
  );
}

function Tools({ parent }: { parent: ParentProfile }) {
  const app = useAppState();
  const [note, setNote] = useState<string | null>(null);
  const flash = (m: string) => { setNote(m); window.setTimeout(() => setNote(null), 5000); };

  // restore flow state
  const [preview, setPreview] = useState<BackupPreview | null>(null);
  const [pendingRaw, setPendingRaw] = useState<string | null>(null);
  const [restoreReauth, setRestoreReauth] = useState(false);

  // delete-all flow state
  const [deleteReauth, setDeleteReauth] = useState(false);
  const [deleteAuthed, setDeleteAuthed] = useState(false);
  const [typed, setTyped] = useState("");

  // reset-learner flow
  const [resetLearnerId, setResetLearnerId] = useState("");
  const [resetReauth, setResetReauth] = useState(false);

  function exportBackup() {
    const backup = buildBackup(app.state);
    download(`nova-backup-${new Date().toISOString().slice(0, 10)}.json`, "application/json", JSON.stringify(backup, null, 2));
    flash("Backup exported. It excludes the Parent PIN and all secrets. It may contain private learner data — store it safely.");
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setPreview(null); setPendingRaw(null); setRestoreReauth(false);
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { flash("Backup file is too large."); return; }
    const raw = await file.text();
    const parsed = parseBackup(raw);
    if (!parsed.ok) { flash(`Cannot restore: ${parsed.error}`); return; }
    setPreview(backupPreview(parsed.backup));
    setPendingRaw(raw);
  }

  function applyRestore() {
    if (!pendingRaw) return;
    const result = restoreWithRollback(app.state, pendingRaw);
    if (!result.ok) { flash(`Restore failed and was rolled back: ${result.error}`); return; }
    app.replaceState(result.state);
    setPreview(null); setPendingRaw(null); setRestoreReauth(false);
    flash("Backup restored.");
  }

  function fullReset() {
    app.replaceState(initialAppState());
    window.setTimeout(() => {
      if (typeof window !== "undefined") {
        deleteAllNovaData(window.localStorage);
        window.sessionStorage.removeItem("nova.parent.session.v1");
        // Intentional hard reload after a full wipe so the app re-hydrates from
        // now-empty storage (client navigation would keep stale in-memory state).
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = "/";
      }
    }, 40);
  }

  function resetLearner() {
    if (!resetLearnerId) return;
    app.deleteLearner(resetLearnerId);
    setResetLearnerId(""); setResetReauth(false);
    flash("Learner reset.");
  }

  return (
    <PageContainer width="narrow">
      <PageHeader eyebrow="Parent Mode · Pilot tools" title="Pilot tools" subtitle="Backup, restore, and reset local pilot data. Destructive actions require your PIN." />

      {note ? <p role="status" className="mb-4 rounded-field bg-cyan-400/12 p-3 text-sm text-cyan-200 ring-1 ring-cyan-400/30">{note}</p> : null}

      <Card className="mb-4">
        <div className="flex items-center justify-between">
          <span className="text-ink-muted">Version</span>
          <Badge tone="neutral">{APP_VERSION} · {RELEASE_TYPE} · schema v{STORAGE_SCHEMA_VERSION}</Badge>
        </div>
      </Card>

      <Card className="mb-4">
        <h2 className="font-display text-h3 text-ink">Backup</h2>
        <p className="mt-1 text-sm text-ink-muted">Exports a JSON backup of local Nova data. Excludes the Parent PIN and any secrets.</p>
        <Button variant="secondary" className="mt-3" onClick={exportBackup}>Export local backup (JSON)</Button>
      </Card>

      <Card className="mb-4">
        <h2 className="font-display text-h3 text-ink">Restore</h2>
        <p className="mt-1 text-sm text-ink-muted">Restores from a Nova backup file. The current data is snapshotted first and rolled back if the backup is invalid.</p>
        <input type="file" accept="application/json,.json" onChange={onFile} className="mt-3 block text-sm text-ink" aria-label="Choose a backup file" />
        {preview ? (
          <div className="mt-3 rounded-field bg-surface/70 p-3 text-sm text-ink ring-1 ring-border">
            <p className="font-semibold">Preview</p>
            <p>{preview.learners} learner(s) · {preview.creations} creation(s) · {preview.feedback} feedback · {preview.curriculumEvidence} evidence</p>
            <p className="text-ink-faint">From app {preview.applicationVersion}, schema v{preview.storageSchemaVersion}</p>
            {!restoreReauth ? (
              <Button size="sm" className="mt-2" onClick={() => setRestoreReauth(true)}>Continue to restore</Button>
            ) : (
              <>
                <p className="mt-2 text-warning">This replaces current local data. Confirm your PIN to proceed.</p>
                <Reauth parent={parent} label="Parent PIN to restore" onOk={applyRestore} />
              </>
            )}
          </div>
        ) : null}
      </Card>

      <Card className="mb-4">
        <h2 className="font-display text-h3 text-ink">Reset one learner</h2>
        <SelectField
          label="Learner"
          value={resetLearnerId}
          options={[{ value: "", label: "Select a learner" }, ...app.state.learners.map((l) => ({ value: l.id, label: l.displayName }))]}
          onChange={(e) => { setResetLearnerId(e.target.value); setResetReauth(false); }}
        />
        {resetLearnerId ? (
          !resetReauth ? (
            <Button variant="secondary" size="sm" className="mt-2" onClick={() => setResetReauth(true)}>Continue</Button>
          ) : (
            <Reauth parent={parent} label="Parent PIN to reset this learner" onOk={resetLearner} />
          )
        ) : null}
      </Card>

      <Card className="mb-4" tone="purple">
        <h2 className="font-display text-h3 text-ink">Delete all Nova data</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Permanently deletes every Nova key in this browser (profiles, creations, evidence, feedback, sessions).
          Unrelated website data is not touched. Export a backup first if you may need the data.
        </p>
        {!deleteReauth ? (
          <Button variant="danger" className="mt-3" onClick={() => setDeleteReauth(true)}>Delete all Nova data…</Button>
        ) : !deleteAuthed ? (
          <Reauth parent={parent} label="Parent PIN to delete all data" onOk={() => setDeleteAuthed(true)} />
        ) : (
          <div className="mt-3">
            <TextField label='Type DELETE to confirm' value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
            <Button variant="danger" size="sm" className="mt-2" disabled={typed !== "DELETE"} onClick={fullReset}>
              Permanently delete everything
            </Button>
          </div>
        )}
      </Card>

      <ButtonLink href="/parent" variant="ghost">Back to Parent Mode</ButtonLink>
    </PageContainer>
  );
}

export default function PilotToolsPage() {
  return <ParentGuard>{(parent) => <Tools parent={parent} />}</ParentGuard>;
}
