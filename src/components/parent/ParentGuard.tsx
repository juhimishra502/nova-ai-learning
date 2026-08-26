"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { PageContainer } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { ButtonLink } from "@/components/ui/Button";
import { useAppState } from "@/lib/data/AppStateProvider";
import { ParentGate } from "@/components/parent/ParentGate";
import { validParentSession, startParentSession, clearParentSession, touchParentSession } from "@/lib/parent/session";
import type { ParentProfile } from "@/lib/data/types";

/**
 * Wraps a Parent-Mode protected page with the same session gate the main Parent
 * Mode uses: PIN unlock, idle auto-lock, session-scoped state. Renders
 * `children(parent, onLock)` only after a valid unlock.
 */
export function ParentGuard({ children }: { children: (parent: ParentProfile, onLock: () => void) => ReactNode }) {
  const app = useAppState();
  const [checked, setChecked] = useState(false);
  const [unlockedParentId, setUnlockedParentId] = useState<string | null>(null);
  const [lockReason, setLockReason] = useState<"locked" | "expired" | null>(null);
  const didCheck = useRef(false);

  useEffect(() => {
    if (didCheck.current) return;
    didCheck.current = true;
    queueMicrotask(() => {
      const s = typeof window !== "undefined" ? validParentSession(window.sessionStorage) : null;
      setUnlockedParentId(s ? s.parentId : null);
      setChecked(true);
    });
  }, []);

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
          <span aria-hidden className="text-5xl">🛡️</span>
          <h1 className="mt-4 text-h1 text-ink">No parent profile available</h1>
          <p className="mt-3 text-ink-muted">Parent Mode needs a parent or guardian profile.</p>
          <ButtonLink href="/home" variant="ghost" className="mt-4">Return home</ButtonLink>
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
      {children(unlockedParent, onLock)}
    </div>
  );
}
