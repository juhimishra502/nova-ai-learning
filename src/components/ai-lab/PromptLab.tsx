"use client";

/**
 * Prompt Lab — the first AI Lab activity. Keeps Nova's "thinking first, AI
 * second" rule: the learner writes a prompt AND predicts the answer before the
 * model runs, then compares and revises. Talks only to the same-origin backend
 * proxy at /api/ai-lab (never a provider directly).
 */
import { useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { aiLabLiveConfigured } from "@/lib/ai-lab/config";
import type { AiLabResponse } from "@/lib/ai-lab/types";

const fieldClass =
  "min-h-[3rem] w-full rounded-field bg-space-900/70 px-4 py-3 text-base text-ink " +
  "ring-1 ring-border placeholder:text-ink-faint transition hover:ring-border-strong " +
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400";

export function PromptLab() {
  const live = aiLabLiveConfigured();
  const sessionId = useRef<string>(
    typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "sess",
  );
  const [prompt, setPrompt] = useState("");
  const [prediction, setPrediction] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AiLabResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    if (prompt.trim().length === 0) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/ai-lab", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ prompt, sessionId: sessionId.current }),
      });
      const data = (await res.json()) as AiLabResponse;
      setResult(data);
    } catch {
      setError("Couldn't reach the AI Lab. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {!live ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-field bg-warning/10 px-4 py-3 text-sm text-warning ring-1 ring-warning/30"
        >
          <span aria-hidden>🧪</span>
          Practice mode — responses are <strong>simulated</strong>, not a real AI yet. A real model
          plugs in later, behind parent consent and safety checks.
        </div>
      ) : null}

      <Card>
        <label className="block">
          <span className="font-display font-semibold text-ink">1. Write your prompt</span>
          <p className="mb-2 text-sm text-ink-muted">Ask the AI to do a task — be as clear as you can.</p>
          <textarea
            className={fieldClass}
            rows={3}
            value={prompt}
            maxLength={500}
            placeholder="e.g. Explain how a rainbow forms, for a 12-year-old, in 3 steps."
            onChange={(e) => setPrompt(e.target.value)}
          />
        </label>

        <label className="mt-5 block">
          <span className="font-display font-semibold text-ink">2. Predict first</span>
          <p className="mb-2 text-sm text-ink-muted">
            Before you run it: what do you think the AI will say? (Thinking first!)
          </p>
          <textarea
            className={fieldClass}
            rows={2}
            value={prediction}
            maxLength={500}
            placeholder="Your prediction…"
            onChange={(e) => setPrediction(e.target.value)}
          />
        </label>

        <div className="mt-5 flex justify-end">
          <Button onClick={run} disabled={busy || prompt.trim().length === 0} trailingIcon="✨">
            {busy ? "Thinking…" : "Run the prompt"}
          </Button>
        </div>
      </Card>

      {error ? (
        <p role="alert" className="rounded-field bg-danger/10 p-4 text-sm text-danger ring-1 ring-danger/30">
          {error}
        </p>
      ) : null}

      {result ? (
        <Card tone={result.ok ? "cyan" : "purple"}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <h3 className="font-display text-h3 text-ink">
              {result.ok ? "The AI's response" : "Let's adjust"}
            </h3>
            <Badge tone={result.simulated ? "warning" : "success"}>
              {result.simulated ? "Simulated" : "Live AI"}
            </Badge>
          </div>

          {result.ok ? (
            <>
              <pre className="whitespace-pre-wrap rounded-field bg-space-900/60 p-4 font-body text-ink ring-1 ring-border">
                {result.reply}
              </pre>
              {prediction.trim() ? (
                <div className="mt-4 rounded-field bg-surface/60 p-4 ring-1 ring-border">
                  <p className="text-sm font-semibold text-cyan-300">Your prediction was:</p>
                  <p className="mt-1 text-ink-muted">{prediction}</p>
                  <p className="mt-2 text-sm text-ink-muted">
                    How close was it? Edit your prompt and predict again to see what changes.
                  </p>
                </div>
              ) : null}
            </>
          ) : (
            <p className="text-ink">{result.refusal}</p>
          )}
        </Card>
      ) : null}
    </div>
  );
}
