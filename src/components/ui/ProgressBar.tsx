import { cn } from "@/lib/cn";

type ProgressTone = "cyan" | "purple" | "success";

export type ProgressBarProps = {
  value: number;
  max?: number;
  label?: string;
  /** Show the numeric "x / y" readout next to the label. */
  showValue?: boolean;
  tone?: ProgressTone;
  className?: string;
};

const toneFill: Record<ProgressTone, string> = {
  cyan: "bg-gradient-to-r from-cyan-500 to-cyan-300",
  purple: "bg-gradient-to-r from-purple-500 to-purple-300",
  success: "bg-gradient-to-r from-success to-cyan-300",
};

export function ProgressBar({
  value,
  max = 100,
  label,
  showValue = false,
  tone = "cyan",
  className,
}: ProgressBarProps) {
  const safeMax = max <= 0 ? 100 : max;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const pct = Math.round((clamped / safeMax) * 100);

  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label || showValue ? (
        <div className="flex items-center justify-between gap-2 text-sm font-semibold text-ink-muted">
          {label ? <span>{label}</span> : <span />}
          {showValue ? (
            <span className="tabular-nums text-cyan-300">
              {clamped} / {safeMax}
            </span>
          ) : null}
        </div>
      ) : null}

      <div
        role="progressbar"
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-label={label ?? "Progress"}
        className="h-3 w-full overflow-hidden rounded-pill bg-space-900 ring-1 ring-border"
      >
        <div
          className={cn(
            "h-full rounded-pill transition-[width] duration-[var(--duration-slow)] ease-[var(--ease-out)]",
            toneFill[tone],
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
