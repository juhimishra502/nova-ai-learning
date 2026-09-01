"use client";

/**
 * Browsable catalog of every concept in the local library, grouped and
 * filterable by subject. Selecting a card opens its visual lesson.
 */
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EXPLAIN_CONCEPTS } from "@/lib/explain/concepts";
import { classLabel } from "@/lib/explain/grades";
import { EXPLAIN_SUBJECTS, type ExplainConcept, type ExplainSubject } from "@/lib/explain/types";

type Filter = ExplainSubject | "All";

const SUBJECT_ICON: Record<ExplainSubject, string> = {
  Maths: "🔢",
  Science: "🔬",
  History: "🏛️",
  Geography: "🌍",
  "AI & Technology": "🤖",
};

export function ExplainCatalog({ onPick }: { onPick: (concept: ExplainConcept) => void }) {
  const [filter, setFilter] = useState<Filter>("All");

  const visible = useMemo(
    () => (filter === "All" ? EXPLAIN_CONCEPTS : EXPLAIN_CONCEPTS.filter((c) => c.subject === filter)),
    [filter],
  );

  const filters: Filter[] = ["All", ...EXPLAIN_SUBJECTS];

  return (
    <section aria-label="Concept library">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by subject">
        {filters.map((f) => {
          const active = filter === f;
          return (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={active}
              className={[
                "min-h-touch rounded-pill px-4 text-sm font-semibold ring-1 transition",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus",
                active
                  ? "bg-primary text-on-primary ring-primary"
                  : "bg-surface-raised text-ink-muted ring-border hover:text-ink hover:ring-border-strong",
              ].join(" ")}
            >
              {f !== "All" ? (
                <span aria-hidden className="mr-1.5">
                  {SUBJECT_ICON[f]}
                </span>
              ) : null}
              {f}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-sm text-ink-muted">
        {visible.length} concept{visible.length === 1 ? "" : "s"}
        {filter === "All" ? ` across ${EXPLAIN_SUBJECTS.length} subjects` : ` in ${filter}`}. Pick one, or search above.
      </p>

      <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((concept) => (
          <li key={concept.id}>
            <Card
              as="article"
              interactive
              tone="default"
              className="h-full cursor-pointer"
              role="button"
              tabIndex={0}
              aria-label={`Explain ${concept.title}`}
              onClick={() => onPick(concept)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  onPick(concept);
                }
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <span aria-hidden className="text-3xl">
                  {concept.icon}
                </span>
                <div className="flex flex-col items-end gap-1">
                  <Badge tone="cyan">{concept.subject}</Badge>
                  <Badge tone="purple">{classLabel(concept.classMin, concept.classMax)}</Badge>
                </div>
              </div>
              <h3 className="mt-3 font-display text-h3 text-ink">{concept.title}</h3>
              <p className="mt-1 text-sm text-ink-muted">{concept.summary}</p>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
