"use client";

/**
 * AI Lab route. Hidden from the menu and gated: a parent must switch it on
 * before a learner can use it. This is a PLACEHOLDER consent gate (a localStorage
 * flag); a production build binds it to Parent-Mode PIN + verified parental
 * consent (see docs/ai-lab-plan.md §2, §5). Runs in mock/practice mode by
 * default — no real model, no external calls.
 */
import { useEffect, useState } from "react";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { AI_LAB_CONSENT_KEY } from "@/lib/ai-lab/config";
import { PromptLab } from "@/components/ai-lab/PromptLab";

export default function AiLabPage() {
  const [mounted, setMounted] = useState(false);
  const [consented, setConsented] = useState(false);

  useEffect(() => {
    // Deferred so the state updates don't run synchronously inside the effect
    // body (avoids cascading-render lint) — reads client-only localStorage.
    queueMicrotask(() => {
      setMounted(true);
      try {
        setConsented(window.localStorage.getItem(AI_LAB_CONSENT_KEY) === "1");
      } catch {
        /* storage unavailable */
      }
    });
  }, []);

  function setConsent(on: boolean) {
    try {
      if (on) window.localStorage.setItem(AI_LAB_CONSENT_KEY, "1");
      else window.localStorage.removeItem(AI_LAB_CONSENT_KEY);
    } catch {
      /* ignore */
    }
    setConsented(on);
  }

  if (!mounted) return null;

  return (
    <PageContainer width="default">
      <PageHeader
        eyebrow="AI Lab · beta"
        title="Prompt Lab"
        subtitle="Practice building with AI the Nova way — write a prompt, predict the answer, then compare and improve."
        actions={<Badge tone="warning" icon="🧪">Practice mode</Badge>}
      />

      {consented ? (
        <>
          <PromptLab />
          <div className="mt-8 border-t border-border/60 pt-4">
            <Button variant="ghost" size="sm" onClick={() => setConsent(false)}>
              Turn AI Lab off (parent)
            </Button>
          </div>
        </>
      ) : (
        <Card tone="purple" className="mx-auto max-w-xl text-center">
          <span aria-hidden className="text-4xl">🛡️</span>
          <h2 className="mt-3 font-display text-h2 text-ink">AI Lab is switched off</h2>
          <p className="mt-2 text-ink-muted">
            AI Lab is where a learner practises with a real AI model. Because that
            means going online, a parent or guardian switches it on — and it stays
            in safe practice mode (simulated, no real AI) until a provider is set up.
          </p>
          <div className="mt-5">
            <Button onClick={() => setConsent(true)} trailingIcon="→">
              Enable AI Lab (parent)
            </Button>
          </div>
          <p className="mt-3 text-xs text-ink-faint">
            Placeholder consent — a production build requires Parent-Mode sign-in
            and verified parental consent first.
          </p>
        </Card>
      )}
    </PageContainer>
  );
}
