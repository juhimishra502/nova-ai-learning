"use client";

import { useAppState } from "@/lib/data/AppStateProvider";

/**
 * Small, non-distracting local-save indicator with a screen-reader live region.
 * It never claims "saved" when a write failed. A visible amber pill appears only
 * on failure; a subtle "Local demo" tag shows in demo states. No animation, so
 * reduced-motion is inherently respected.
 */
export function SaveStatus() {
  const { saveStatus, isDemo, hydrated } = useAppState();
  if (!hydrated) return null;

  const message =
    saveStatus === "error"
      ? "Nova cannot save changes in this browser right now."
      : saveStatus === "saving"
        ? "Saving…"
        : saveStatus === "saved"
          ? "Saved locally"
          : "";

  return (
    <>
      <div className="sr-only" role="status" aria-live="polite">
        {message}
      </div>
      {saveStatus === "error" ? (
        <div
          role="alert"
          className="fixed bottom-3 left-3 z-50 max-w-xs rounded-field bg-warning/15 px-3 py-2 text-sm font-semibold text-warning ring-1 ring-warning/40 backdrop-blur"
        >
          ⚠️ Nova cannot save changes in this browser right now. Your current
          progress is still here until you leave.
        </div>
      ) : isDemo ? (
        <div className="pointer-events-none fixed bottom-3 left-3 z-40 rounded-pill bg-space-850/72 px-2.5 py-1 text-xs text-ink-faint ring-1 ring-border">
          Local demo · fictional data
        </div>
      ) : null}
    </>
  );
}
