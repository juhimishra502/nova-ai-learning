"use client";

/**
 * AskNovaLauncher — a persistent, ambient way for a learner to "ask Nova" to
 * explain any concept from anywhere in the app. It is intentionally NOT a menu
 * destination: a small floating Nova button sits in the corner, and tapping it
 * opens an overlay with the search → animated visual lesson flow, then returns
 * the learner to whatever they were doing.
 *
 * The overlay replicates the app's Modal accessibility (Escape to close,
 * focus moved into the dialog and restored on close, background scroll locked,
 * backdrop click to dismiss) but is wider and scrollable to fit the animated
 * lesson.
 */
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ExplainExperience } from "./ExplainExperience";

const FOCUSABLE =
  'a[href],button:not([disabled]),textarea,input,select,[tabindex]:not([tabindex="-1"])';

export function AskNovaLauncher() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();

  const close = useCallback(() => setOpen(false), []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusable = Array.from(
        panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [close],
  );

  useEffect(() => {
    if (!open) return;
    const { body } = document;
    const trigger = triggerRef.current;
    const prevOverflow = body.style.overflow;
    body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    // Move focus into the dialog (the search input, ideally).
    const focusTarget = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    (focusTarget ?? panelRef.current)?.focus();
    return () => {
      body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      // Restore focus to the trigger for keyboard users.
      trigger?.focus?.();
    };
  }, [open, handleKeyDown]);

  return (
    <>
      {/* Floating trigger — present on every app-shell page, not in the menu. */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="Ask Nova to explain a concept"
        className={[
          "fixed right-4 bottom-24 z-40 lg:right-6 lg:bottom-6",
          "inline-flex items-center gap-2 rounded-pill px-4 py-3 font-display font-semibold",
          "bg-primary text-on-primary shadow-glow-cyan ring-1 ring-cyan-200/50",
          "transition hover:brightness-110 active:scale-[0.97]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
        ].join(" ")}
      >
        <span aria-hidden className="text-lg leading-none">
          ✦
        </span>
        <span className="hidden sm:inline">Ask Nova</span>
      </button>

      {open ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-2 sm:items-center sm:p-4">
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close"
            tabIndex={-1}
            onClick={close}
            className="absolute inset-0 cursor-default bg-space-950/80 backdrop-blur-sm nova-animate-fade-in"
          />

          <div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            tabIndex={-1}
            className="relative z-10 flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-card-lg bg-surface-raised shadow-raised ring-1 ring-border-strong outline-none nova-animate-fade-in"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border/60 p-5 sm:p-6">
              <div>
                <h2 id={titleId} className="flex items-center gap-2 text-h2 text-ink">
                  <span aria-hidden>✦</span> Ask Nova
                </h2>
                <p id={descId} className="mt-1 text-sm text-ink-muted">
                  Ask about any concept and Nova teaches it with an animated visual.
                </p>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label="Close"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-pill text-lg text-ink-muted transition hover:bg-white/5 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                ✕
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6">
              <ExplainExperience showCatalog={false} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
