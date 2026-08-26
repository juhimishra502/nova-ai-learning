import { forwardRef, useId } from "react";
import type { InputHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type TextFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "id"
> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  id?: string;
};

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  function TextField(
    { label, hint, error, id, className, required, ...props },
    ref,
  ) {
    const autoId = useId();
    const inputId = id ?? autoId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={inputId}
          className="font-display text-base font-semibold text-ink"
        >
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-1 text-cyan-300">
              *
            </span>
          ) : null}
        </label>

        <input
          ref={ref}
          id={inputId}
          required={required}
          aria-describedby={cn(hintId, errorId) || undefined}
          aria-invalid={error ? true : undefined}
          className={cn(
            "min-h-touch w-full rounded-field bg-space-900/70 px-4 text-base text-ink",
            "ring-1 ring-border placeholder:text-ink-faint",
            "transition-[box-shadow,background-color] duration-[var(--duration-base)]",
            "hover:ring-border-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
            error ? "ring-danger focus-visible:ring-danger" : null,
            className,
          )}
          {...props}
        />

        {hint && !error ? (
          <p id={hintId} className="text-sm text-ink-muted">
            {hint}
          </p>
        ) : null}
        {error ? (
          <p id={errorId} className="text-sm font-semibold text-danger">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);
