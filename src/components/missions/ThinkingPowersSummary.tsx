import type { ThinkingPower } from "@/lib/data/types";
import { THINKING_POWER_PRACTICE } from "@/lib/data/thinkingPowers";
import type { ThinkingPowerId } from "@/lib/data/constants";
import { Card } from "@/components/ui/Card";
import { CinematicOptionArt } from "@/components/visuals/CinematicOptionArt";

const POWER_MARK: Record<ThinkingPowerId, string> = {
  "independent-thinker": "01",
  "ai-detective": "02",
  "idea-improver": "03",
  "creative-builder": "04",
  "clear-communicator": "05",
};

const POWER_VISUAL: Record<ThinkingPowerId, string> = {
  "independent-thinker": "/experience/thinking-independent.jpg",
  "ai-detective": "/experience/thinking-detective.jpg",
  "idea-improver": "/experience/thinking-improver.jpg",
  "creative-builder": "/experience/thinking-builder.jpg",
  "clear-communicator": "/experience/thinking-communicator.jpg",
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
          <Card
            as="li"
            key={p.id}
            tone="default"
            interactive
            padded={false}
            className="group min-h-[13.5rem] overflow-hidden"
          >
            <CinematicOptionArt
              src={POWER_VISUAL[p.id]}
              className="h-full min-h-[13.5rem] rounded-card"
            >
              <div className="flex h-full min-h-[13.5rem] flex-col justify-between p-5">
              <span
                aria-hidden="true"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-primary/55 bg-black/55 font-mono text-[0.66rem] font-bold tracking-[0.12em] text-white shadow-[0_0_22px_-8px_var(--color-primary)] backdrop-blur-md"
              >
                {POWER_MARK[p.id]}
              </span>

                <div className="max-w-[23rem] min-w-0">
                  <p className="mb-1 text-[0.6rem] font-bold uppercase tracking-[0.18em] text-cyan-300">
                    Thinking power
                  </p>
                  <h3 className="font-display text-xl font-semibold text-white">
                  {p.label}
                </h3>
                {observed ? (
                    <p className="mt-1 text-sm font-semibold text-cyan-200">
                    Practised {p.observationCount}{" "}
                    {p.observationCount === 1 ? "time" : "times"} so far
                  </p>
                ) : (
                    <p className="mt-1 text-sm leading-relaxed text-white/74">
                    {THINKING_POWER_PRACTICE[p.id]}
                  </p>
                )}
                </div>
              </div>
            </CinematicOptionArt>
          </Card>
        );
      })}
    </ul>
  );
}
