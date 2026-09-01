"use client";

import { forwardRef, type ReactNode } from "react";
import { cn } from "@/lib/cn";

/** A selectable pill/chip. Toggle semantics via aria-pressed. 44px min height. */
export function OptionChip({
  selected,
  onToggle,
  children,
  icon,
}: {
  selected: boolean;
  onToggle: () => void;
  children: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-touch items-center gap-2 rounded-[0.7rem] px-4 py-2 font-display font-semibold",
        "border transition duration-[var(--duration-base)]",
        selected
          ? "border-cyan-400/70 bg-cyan-400/12 text-cyan-200 shadow-glow-cyan"
          : "border-border bg-space-850/72 text-ink-muted hover:-translate-y-0.5 hover:border-border-strong hover:bg-space-700/72 hover:text-ink",
      )}
    >
      {icon ? (
        <span aria-hidden="true" className="text-lg leading-none">
          {icon}
        </span>
      ) : null}
      {children}
      <span
        aria-hidden="true"
        className={cn(
          "ml-1 h-1.5 w-1.5 rounded-full transition",
          selected ? "bg-cyan-300 shadow-[0_0_10px_var(--color-primary)]" : "bg-ink/16",
        )}
      />
    </button>
  );
}

/** A labelled checkbox row (native checkbox for screen readers). */
export function ToggleRow({
  checked,
  onChange,
  label,
  description,
  icon,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex min-h-touch cursor-pointer items-start gap-3 rounded-[0.75rem] border p-3",
        "transition duration-[var(--duration-base)]",
        checked
          ? "border-cyan-400/50 bg-cyan-400/9"
          : "border-border bg-space-850/72 hover:border-border-strong hover:bg-space-700/72",
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition",
          checked ? "border-cyan-400/65 bg-cyan-400/25" : "border-border bg-space-800",
        )}
      >
        <span
          className={cn(
            "absolute left-1 top-1 h-4 w-4 rounded-full bg-ink/70 shadow-sm transition-transform duration-300",
            checked && "translate-x-5 bg-ink shadow-[0_0_12px_var(--color-primary)]",
          )}
        />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-display font-semibold text-ink">
          {icon ? (
            <span aria-hidden="true" className="leading-none">
              {icon}
            </span>
          ) : null}
          {label}
        </span>
        {description ? (
          <span className="mt-0.5 block text-sm text-ink-muted">
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}

/** A radio "card" for single-choice groups. */
export function ChoiceCard({
  name,
  value,
  checked,
  onSelect,
  title,
  description,
  icon,
}: {
  name: string;
  value: string;
  checked: boolean;
  onSelect: (value: string) => void;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex min-h-touch cursor-pointer items-start gap-3 rounded-[0.8rem] border p-4",
        "transition duration-[var(--duration-base)]",
        checked
          ? "border-cyan-400/70 bg-cyan-400/10 shadow-glow-cyan"
          : "border-border bg-space-850/72 hover:-translate-y-0.5 hover:border-border-strong hover:bg-space-700/72",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        className="mt-1 h-4 w-4 shrink-0 accent-cyan-400"
      />
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
          {icon ? (
            <span aria-hidden="true" className="leading-none">
              {icon}
            </span>
          ) : null}
          {title}
        </span>
        {description ? (
          <span className="mt-1 block text-sm text-ink-muted">
            {description}
          </span>
        ) : null}
      </span>
    </label>
  );
}

/** Focusable error summary. The page focuses it on failed validation so
 *  keyboard + screen-reader users are moved to the errors. */
export const ErrorSummary = forwardRef<
  HTMLDivElement,
  { errors: string[]; id?: string }
>(function ErrorSummary({ errors, id }, ref) {
  if (errors.length === 0) return null;
  return (
    <div
      ref={ref}
      id={id}
      tabIndex={-1}
      role="alert"
      aria-live="assertive"
      className="rounded-field bg-danger/12 p-4 ring-1 ring-danger/50 outline-none"
    >
      <p className="font-display font-semibold text-danger">
        {errors.length === 1
          ? "Please fix this to continue:"
          : `Please fix these ${errors.length} things to continue:`}
      </p>
      <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-ink">
        {errors.map((e) => (
          <li key={e}>{e}</li>
        ))}
      </ul>
    </div>
  );
});
