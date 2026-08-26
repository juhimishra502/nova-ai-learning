import type { ThinkingPower } from "@/lib/data/types";
import { THINKING_POWER_PRACTICE } from "@/lib/data/thinkingPowers";
import type { ThinkingPowerId } from "@/lib/data/constants";
import { Card } from "@/components/ui/Card";

const POWER_ICON: Record<ThinkingPowerId, string> = {
  "independent-thinker": "🧠",
  "ai-detective": "🔍",
  "idea-improver": "🔧",
  "creative-builder": "🎨",
  "clear-communicator": "🗣️",
};

/**
 * Shows the five Thinking Powers as observable evidence counts — never a
 * score, percentile, ranking, or comparison. When a power has no evidence yet,
 * it shows neutral guidance on how to practise the behaviour.
 */
export function ThinkingPowersSummary({ powers }: { powers: ThinkingPower[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {powers.map((p) => {
        const observed = p.observationCount > 0;
        return (
          <Card as="li" key={p.id} tone="default">
            <div className="flex items-start gap-3">
              <span aria-hidden="true" className="text-2xl leading-none">
                {POWER_ICON[p.id]}
              </span>
              <div className="min-w-0">
                <h3 className="font-display font-semibold text-ink">
                  {p.label}
                </h3>
                {observed ? (
                  <p className="mt-1 text-sm font-semibold text-cyan-300">
                    Practised {p.observationCount}{" "}
                    {p.observationCount === 1 ? "time" : "times"} so far
                  </p>
                ) : (
                  <p className="mt-1 text-sm text-ink-muted">
                    {THINKING_POWER_PRACTICE[p.id]}
                  </p>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </ul>
  );
}
