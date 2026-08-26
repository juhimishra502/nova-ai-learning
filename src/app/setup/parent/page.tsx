"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SetupContainer } from "@/components/setup/SetupContainer";
import { ErrorSummary, ToggleRow } from "@/components/setup/controls";
import { TextField } from "@/components/ui/TextField";
import { Card } from "@/components/ui/Card";
import { useAppState } from "@/lib/data/AppStateProvider";
import { useSetupDraft } from "@/components/setup/SetupDraftProvider";
import { hashPin, isValidPinFormat } from "@/lib/data/pin";
import { newId, nowIso } from "@/lib/data/util";
import type { ParentProfile } from "@/lib/data/types";

export default function ParentSetupPage() {
  const router = useRouter();
  const { createParent, hydrated } = useAppState();
  const { draft, update } = useSetupDraft();

  const [displayName, setDisplayName] = useState("");
  const [pin, setPin] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);

  if (!hydrated) return <SetupLoading />;

  function validate(): string[] {
    const errs: string[] = [];
    if (!displayName.trim()) errs.push("Enter a display name.");
    if (!isValidPinFormat(pin)) errs.push("The PIN must be exactly 4 digits.");
    if (pin !== pinConfirm) errs.push("The two PINs do not match.");
    if (!consent) errs.push("Please give consent to create a local demo profile.");
    return errs;
  }

  async function handleSubmit() {
    const errs = validate();
    setErrors(errs);
    if (errs.length > 0) {
      requestAnimationFrame(() => errorRef.current?.focus());
      return;
    }
    setSubmitting(true);
    try {
      const { hash, salt } = await hashPin(pin);
      const parent: ParentProfile = {
        id: newId("parent"),
        displayName: displayName.trim(),
        learnerIds: [],
        pinHash: hash,
        pinSalt: salt,
        createdAt: nowIso(),
        updatedAt: nowIso(),
      };
      createParent(parent);
      update({ parentId: parent.id, role: draft.role ?? "parent" });
      router.push("/setup/learner");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SetupContainer
      eyebrow="Parent or guardian setup"
      title="Create your grown-up account"
      subtitle="This unlocks Parent Mode and lets you set up a learner. It stays on this device."
      onContinue={() => void handleSubmit()}
      continueLabel={submitting ? "Saving…" : "Continue"}
      continueDisabled={submitting}
      banner={<ErrorSummary ref={errorRef} errors={errors} />}
    >
      <div className="flex flex-col gap-5">
        <TextField
          label="Display name"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="e.g. Sam’s parent"
          autoComplete="off"
          required
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Parent Mode PIN"
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            hint="4 digits"
            required
          />
          <TextField
            label="Confirm PIN"
            type="password"
            inputMode="numeric"
            maxLength={4}
            value={pinConfirm}
            onChange={(e) =>
              setPinConfirm(e.target.value.replace(/\D/g, "").slice(0, 4))
            }
            required
          />
        </div>

        <ToggleRow
          checked={consent}
          onChange={setConsent}
          label="I agree to create a local demo learner profile on this device."
          description="Nova stores everything locally in this browser. No account, payment, address, phone number, birth date, or ID is collected."
        />

        <Card tone="purple">
          <p className="text-sm text-ink-muted">
            <strong className="text-ink">About the PIN:</strong> it&apos;s a local
            demo convenience that keeps a learner out of Parent Mode on this
            device. It is stored only as a salted hash — never in plain text —
            and is <em>not</em> production-grade security.
          </p>
        </Card>
      </div>
    </SetupContainer>
  );
}

function SetupLoading() {
  return (
    <div className="grid min-h-dvh place-items-center text-ink-muted">
      <span className="font-display text-lg">Loading setup…</span>
    </div>
  );
}
