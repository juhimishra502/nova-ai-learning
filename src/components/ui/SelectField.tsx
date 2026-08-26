import { forwardRef, useId } from "react";
import type { SelectHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectFieldProps = Omit<
  SelectHTMLAttributes<HTMLSelectElement>,
  "id" | "children"
> & {
  label: ReactNode;
  options: SelectOption[];
  placeholder?: string;
  hint?: ReactNode;
  error?: ReactNode;
  id?: string;
};

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  function SelectField(
    { label, options, placeholder, hint, error, id, className, required, ...props },
    ref,
  ) {
    const autoId = useId();
    const selectId = id ?? autoId;
    const hintId = hint ? `${selectId}-hint` : undefined;
    const errorId = error ? `${selectId}-error` : undefined;

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={selectId}
          className="font-display text-base font-semibold text-ink"
        >
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-1 text-cyan-300">
              *
            </span>
          ) : null}
        </label>

        <div className="relative">
          <select
            ref={ref}
            id={selectId}
            required={required}
            defaultValue={props.defaultValue ?? (placeholder ? "" : undefined)}
            aria-describedby={cn(hintId, errorId) || undefined}
            aria-invalid={error ? true : undefined}
            className={cn(
              "min-h-touch w-full appearance-none rounded-field bg-space-900/70 px-4 pr-11 text-base text-ink",
              "ring-1 ring-border",
              "transition-[box-shadow,background-color] duration-[var(--duration-base)]",
              "hover:ring-border-strong focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400",
              error ? "ring-danger focus-visible:ring-danger" : null,
              className,
            )}
            {...props}
          >
            {placeholder ? (
              <option value="" disabled>
                {placeholder}
              </option>
            ) : null}
            {options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))}
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-cyan-300"
          >
            ▾
          </span>
        </div>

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
