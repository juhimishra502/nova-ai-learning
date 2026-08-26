"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { NovaWordmark } from "@/components/layout/NovaWordmark";
import { Button } from "@/components/ui/Button";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Modal } from "@/components/ui/Modal";
import { useSetupDraft } from "./SetupDraftProvider";

export interface SetupContainerProps {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  /** 1-based step for the progress bar; omit to hide progress. */
  step?: number;
  totalSteps?: number;
  children: ReactNode;
  /** Footer navigation. */
  onBack?: () => void;
  backLabel?: string;
  onContinue?: () => void;
  continueLabel?: string;
  continueDisabled?: boolean;
  /** Slot above the footer, e.g. an ErrorSummary. */
  banner?: ReactNode;
}

export function SetupContainer({
  eyebrow,
  title,
  subtitle,
  step,
  totalSteps,
  children,
  onBack,
  backLabel = "Back",
  onContinue,
  continueLabel = "Continue",
  continueDisabled = false,
  banner,
}: SetupContainerProps) {
  const router = useRouter();
  const { reset } = useSetupDraft();
  const [confirmStartOver, setConfirmStartOver] = useState(false);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col px-gutter py-8">
      <header className="mb-6 flex items-center justify-between gap-3">
        <NovaWordmark className="text-xl" />
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/")}
            aria-label="Exit setup"
          >
            Exit
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setConfirmStartOver(true)}
          >
            Start over
          </Button>
        </div>
      </header>

      {typeof step === "number" && typeof totalSteps === "number" ? (
        <div className="mb-6">
          <ProgressBar
            value={step}
            max={totalSteps}
            tone="cyan"
            label={`Step ${step} of ${totalSteps}`}
          />
        </div>
      ) : null}

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <div className="mb-6">
          {eyebrow ? (
            <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-cyan-300">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="text-h1 text-ink">{title}</h1>
          {subtitle ? (
            <p className="mt-2 text-lg text-ink-muted">{subtitle}</p>
          ) : null}
        </div>

        {children}
      </main>

      {banner ? <div className="mt-6">{banner}</div> : null}

      {onBack || onContinue ? (
        <footer className="mt-8 flex items-center justify-between gap-3">
          {onBack ? (
            <Button variant="secondary" onClick={onBack} leadingIcon="←">
              {backLabel}
            </Button>
          ) : (
            <span />
          )}
          {onContinue ? (
            <Button
              onClick={onContinue}
              disabled={continueDisabled}
              trailingIcon="→"
            >
              {continueLabel}
            </Button>
          ) : null}
        </footer>
      ) : null}

      <Modal
        open={confirmStartOver}
        onClose={() => setConfirmStartOver(false)}
        title="Start setup over?"
        description="This clears what you've entered so far in this setup. Profiles you've already finished are kept."
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setConfirmStartOver(false)}
            >
              Keep going
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                reset();
                setConfirmStartOver(false);
                router.push("/");
              }}
            >
              Yes, start over
            </Button>
          </>
        }
      />
    </div>
  );
}
