"use client";

import { useEffect, useRef, useState } from "react";
import { PageContainer } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { NovaWordmark } from "@/components/layout/NovaWordmark";
import { verifyPin, hashPin, isValidPinFormat } from "@/lib/data/pin";
import {
  cooldownStatus,
  recordFailedAttempt,
  clearCooldown,
} from "@/lib/parent/session";
import { useAppState } from "@/lib/data/AppStateProvider";
import type { ParentProfile } from "@/lib/data/types";

/**
 * Parent Mode access gate. Selects a parent (when several exist), verifies the
 * 4-digit PIN with the existing verifyPin, and applies a local failed-attempt
 * cooldown. The plain PIN never leaves this component's local state and is
 * cleared after every attempt. This is a LOCAL DEMO gate, not production auth.
 */
export function ParentGate({
  parents,
  reason,
  onUnlock,
}: {
  parents: ParentProfile[];
  reason: "locked" | "expired" | null;
  onUnlock: (parentId: string) => void;
}) {
  const app = useAppState();
  const [selectedId, setSelectedId] = useState<string | null>(
    parents.length === 1 ? parents[0].id : null,
  );
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const errorRef = useRef<HTMLParagraphElement>(null);

  const storage = typeof window !== "undefined" ? window.sessionStorage : null;
  const cd = storage ? cooldownStatus(storage, now) : { active: false, remainingMs: 0, attemptsLeft: 5 };

  // Tick while a cooldown is active so the countdown updates + re-enables.
  useEffect(() => {
    if (!cd.active) return;
    const t = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(t);
  }, [cd.active]);

  const selectedParent = parents.find((p) => p.id === selectedId) ?? null;
  const needsPin = Boolean(selectedParent && !selectedParent.pinHash);

  async function createDemoPin() {
    if (!selectedParent) return;
    if (!isValidPinFormat(pin) || pin !== confirmPin) {
      setError("Choose a 4-digit PIN and confirm it.");
      return;
    }
    setSubmitting(true);
    try {
      const cred = await hashPin(pin); // only the salted hash is stored
      app.updateParent(selectedParent.id, { pinHash: cred.hash, pinSalt: cred.salt });
      setPin("");
      setConfirmPin("");
      setError(null);
      onUnlock(selectedParent.id);
    } finally {
      setSubmitting(false);
    }
  }

  async function submit() {
    if (!selectedParent || !storage) return;
    if (cooldownStatus(storage, Date.now()).active) return;
    if (!isValidPinFormat(pin)) {
      setError("Enter your 4-digit PIN.");
      requestAnimationFrame(() => errorRef.current?.focus());
      setPin("");
      return;
    }
    if (!selectedParent.pinHash || !selectedParent.pinSalt) {
      setError("This profile has no PIN set. Set one during setup.");
      setPin("");
      return;
    }
    setSubmitting(true);
    try {
      const okPin = await verifyPin(pin, {
        hash: selectedParent.pinHash,
        salt: selectedParent.pinSalt,
      });
      setPin(""); // never keep the plain PIN around
      if (okPin) {
        clearCooldown(storage);
        setError(null);
        onUnlock(selectedParent.id);
      } else {
        const status = recordFailedAttempt(storage, Date.now());
        setNow(Date.now());
        setError(
          status.active
            ? "Too many attempts. Please wait a moment and try again."
            : "That PIN didn't match. Please try again.",
        );
        requestAnimationFrame(() => errorRef.current?.focus());
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageContainer width="narrow">
      <div className="mx-auto mt-8 max-w-md">
        <div className="mb-8 flex items-center justify-between">
          <NovaWordmark className="text-xl" />
          <Badge tone="neutral" icon="🛡️">Parent Mode</Badge>
        </div>

        <Card>
          <h1 className="text-h1 text-ink">Parent Mode</h1>
          <p className="mt-2 text-ink-muted">
            Enter your PIN to see this learner&apos;s activity. Everything stays on
            this device.
          </p>

          {reason === "expired" ? (
            <p className="mt-3 rounded-field bg-warning/12 p-3 text-sm text-warning ring-1 ring-warning/30" role="status">
              Parent Mode locked after 10 minutes of inactivity.
            </p>
          ) : null}
          {reason === "locked" ? (
            <p className="mt-3 rounded-field bg-white/5 p-3 text-sm text-ink-muted ring-1 ring-border" role="status">
              Parent Mode is locked.
            </p>
          ) : null}

          {parents.length > 1 && !selectedId ? (
            <div className="mt-6">
              <p className="mb-2 font-display font-semibold text-ink">Choose a parent profile</p>
              <ul className="flex flex-col gap-2">
                {parents.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(p.id)}
                      className="flex w-full min-h-touch items-center justify-between rounded-field bg-surface-raised px-4 text-left font-display font-semibold text-ink ring-1 ring-border hover:bg-surface-hover"
                    >
                      {p.displayName}
                      <span aria-hidden="true">→</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : needsPin ? (
            <form
              className="mt-6 flex flex-col gap-4"
              onSubmit={(e) => { e.preventDefault(); void createDemoPin(); }}
            >
              <p className="rounded-field bg-purple-400/10 p-3 text-sm text-ink-muted ring-1 ring-purple-400/20">
                This fictional demo profile needs a local PIN. Choose a temporary
                4-digit demo PIN to continue. Only its salted hash is stored.
              </p>
              <TextField label="New demo PIN" type="password" inputMode="numeric" maxLength={4} autoComplete="off"
                value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} disabled={submitting} />
              <TextField label="Confirm demo PIN" type="password" inputMode="numeric" maxLength={4} autoComplete="off"
                value={confirmPin} onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))} disabled={submitting} />
              {error ? <p ref={errorRef} tabIndex={-1} role="alert" className="text-sm font-semibold text-danger outline-none">{error}</p> : null}
              <Button type="submit" disabled={submitting} block>{submitting ? "Saving…" : "Create demo PIN & unlock"}</Button>
            </form>
          ) : (
            <form
              className="mt-6 flex flex-col gap-4"
              onSubmit={(e) => {
                e.preventDefault();
                void submit();
              }}
            >
              {parents.length > 1 ? (
                <p className="text-sm text-ink-muted">
                  Profile: <strong className="text-ink">{selectedParent?.displayName}</strong>{" "}
                  <button type="button" onClick={() => setSelectedId(null)} className="text-cyan-300 underline underline-offset-4">change</button>
                </p>
              ) : null}
              <TextField
                label="Parent Mode PIN"
                type="password"
                inputMode="numeric"
                maxLength={4}
                autoComplete="off"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                disabled={cd.active || submitting}
              />
              {error ? (
                <p ref={errorRef} tabIndex={-1} role="alert" className="text-sm font-semibold text-danger outline-none">
                  {error}
                </p>
              ) : null}
              {cd.active ? (
                <p className="text-sm text-ink-muted" role="status" aria-live="polite">
                  Try again in {Math.ceil(cd.remainingMs / 1000)}s.
                </p>
              ) : null}
              <Button type="submit" disabled={cd.active || submitting} block>
                {submitting ? "Checking…" : "Unlock Parent Mode"}
              </Button>
            </form>
          )}

          <div className="mt-6">
            <ButtonLink href="/home" variant="ghost" size="sm">← Return to learner home</ButtonLink>
          </div>
        </Card>

        <p className="mt-4 text-center text-xs text-ink-faint">
          Local demo gate — not production security.
        </p>
      </div>
    </PageContainer>
  );
}
