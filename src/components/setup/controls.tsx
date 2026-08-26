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
        "inline-flex min-h-touch items-center gap-2 rounded-pill px-4 py-2 font-display font-semibold",
        "transition-colors duration-[var(--duration-base)]",
        selected
          ? "bg-cyan-400/15 text-cyan-200 ring-2 ring-cyan-400"
          : "bg-surface-raised text-ink-muted ring-1 ring-border hover:bg-surface-hover hover:text-ink",
      )}
    >
      {icon ? (
        <span aria-hidden="true" className="text-lg leading-none">
          {icon}
        </span>
      ) : null}
      {children}
      {selected ? (
        <span aria-hidden="true" className="text-cyan-300">
          ✓
        </span>
      ) : null}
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
        "flex min-h-touch cursor-pointer items-start gap-3 rounded-field p-3",
        "ring-1 transition-colors duration-[var(--duration-base)]",
        checked
          ? "bg-cyan-400/10 ring-cyan-400/50"
          : "bg-surface-raised/60 ring-border hover:bg-surface-hover",
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-cyan-400"
      />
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
        "flex min-h-touch cursor-pointer items-start gap-3 rounded-card p-4",
        "ring-1 transition-colors duration-[var(--duration-base)]",
        checked
          ? "bg-cyan-400/10 ring-2 ring-cyan-400"
          : "bg-surface-raised/60 ring-border hover:bg-surface-hover",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onSelect(value)}
        className="mt-1 h-5 w-5 shrink-0 accent-cyan-400"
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
