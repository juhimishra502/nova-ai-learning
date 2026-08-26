"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { PageContainer } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { useAppState } from "@/lib/data/AppStateProvider";
import { ParentGate } from "@/components/parent/ParentGate";
import { ParentDashboard } from "@/components/parent/ParentDashboard";
import {
  validParentSession,
  startParentSession,
  clearParentSession,
  touchParentSession,
} from "@/lib/parent/session";

export default function ParentModePage() {
  const app = useAppState();
  const [checked, setChecked] = useState(false);
  const [unlockedParentId, setUnlockedParentId] = useState<string | null>(null);
  const [lockReason, setLockReason] = useState<"locked" | "expired" | null>(null);
  const didCheck = useRef(false);

  // Resolve any existing valid session AFTER mount (never render protected data
  // before hydration + this check).
  useEffect(() => {
    if (didCheck.current) return;
    didCheck.current = true;
    // Resolve the persisted session outside the synchronous effect body.
    queueMicrotask(() => {
      const s =
        typeof window !== "undefined"
          ? validParentSession(window.sessionStorage)
          : null;
      setUnlockedParentId(s ? s.parentId : null);
      setChecked(true);
    });
  }, []);

  // Auto-lock: poll the session; when it has expired, lock.
  useEffect(() => {
    if (!unlockedParentId || typeof window === "undefined") return;
    const t = window.setInterval(() => {
      if (!validParentSession(window.sessionStorage)) {
        setUnlockedParentId(null);
        setLockReason("expired");
      }
    }, 5000);
    return () => window.clearInterval(t);
  }, [unlockedParentId]);

  const bump = useCallback(() => {
    if (typeof window !== "undefined") touchParentSession(window.sessionStorage);
  }, []);

  const onUnlock = useCallback((parentId: string) => {
    if (typeof window !== "undefined") startParentSession(window.sessionStorage, parentId);
    setUnlockedParentId(parentId);
    setLockReason(null);
  }, []);

  const onLock = useCallback(() => {
    if (typeof window !== "undefined") clearParentSession(window.sessionStorage);
    setUnlockedParentId(null);
    setLockReason("locked");
  }, []);

  if (!app.hydrated || !checked) {
    return (
      <PageContainer>
        <div role="status" className="py-24 text-center text-ink-muted">
          <span className="font-display text-lg">Loading Parent Mode…</span>
        </div>
      </PageContainer>
    );
  }

  const parents = app.state.parents;
  if (parents.length === 0) {
    return (
      <PageContainer width="narrow">
        <Card className="text-center">
          <span aria-hidden="true" className="text-5xl">🛡️</span>
          <h1 className="mt-4 text-h1 text-ink">No parent profile available</h1>
          <p className="mt-3 text-ink-muted">
            Parent Mode needs a parent or guardian profile. Independent learners
            (set up at 18) aren&apos;t shown in Parent Mode.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
            <ButtonLink href="/setup/parent" variant="secondary">Create a parent profile</ButtonLink>
            <ButtonLink href="/home" variant="ghost">Return to learner home</ButtonLink>
          </div>
        </Card>
      </PageContainer>
    );
  }

  const unlockedParent = parents.find((p) => p.id === unlockedParentId) ?? null;

  if (!unlockedParent) {
    return <ParentGate parents={parents} reason={lockReason} onUnlock={onUnlock} />;
  }

  return (
    <div onPointerDownCapture={bump} onKeyDownCapture={bump}>
      <ParentDashboard parent={unlockedParent} onLock={onLock} />
    </div>
  );
}
