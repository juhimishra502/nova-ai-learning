"use client";

/**
 * ExplainExperience — the top-level flow for the "Explain Anything" page.
 *
 * A kid types a concept → Nova shows a brief "searching my library…" step →
 * then teaches the best-matching concept with an interactive visual lesson. If
 * nothing in the curated library matches, a universal fallback lesson is built
 * so the tutor never dead-ends. Also offers a browsable catalog. Everything is
 * local and offline — the "search" is over the built-in knowledge base.
 */
import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EXPLAIN_CONCEPTS } from "@/lib/explain/concepts";
import { buildFallbackLesson, searchConcepts } from "@/lib/explain/search";
import type { ExplainConcept } from "@/lib/explain/types";
import { ExplainSearch } from "./ExplainSearch";
import { ExplainCatalog } from "./ExplainCatalog";
import { ExplainLesson } from "./ExplainLesson";

type View = "browse" | "searching" | "lesson";

/** Small "searching the library" pause so the background search reads clearly. */
const SEARCH_MS = 550;

function relatedTo(concept: ExplainConcept, exclude: Set<string>): ExplainConcept[] {
  return EXPLAIN_CONCEPTS.filter(
    (c) => c.subject === concept.subject && c.id !== concept.id && !exclude.has(c.id),
  ).slice(0, 3);
}

export function ExplainExperience({
  showCatalog = true,
}: {
  /** When false, the browsable concept grid is hidden — the surface is just the
   *  ask/search flow (used by the ambient "Ask Nova" overlay). */
  showCatalog?: boolean;
}) {
  const [view, setView] = useState<View>("browse");
  const [query, setQuery] = useState("");
  const [concept, setConcept] = useState<ExplainConcept | null>(null);
  const [related, setRelated] = useState<ExplainConcept[]>([]);
  const [usedFallback, setUsedFallback] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);

  function openConcept(next: ExplainConcept, fromFallback: boolean, forQuery: string) {
    setConcept(next);
    setUsedFallback(fromFallback);
    setQuery(forQuery);
    setRelated(relatedTo(next, new Set([next.id])));
    setView("lesson");
  }

  function handleSubmit(raw: string) {
    setQuery(raw);
    setView("searching");
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const { best, matches } = searchConcepts(raw);
      if (best) {
        setConcept(best);
        setUsedFallback(false);
        setRelated(matches.filter((m) => m.id !== best.id).slice(0, 3));
        setView("lesson");
      } else {
        setConcept(buildFallbackLesson(raw));
        setUsedFallback(true);
        setRelated([]);
        setView("lesson");
      }
    }, SEARCH_MS);
  }

  function handleExit() {
    setView("browse");
    setConcept(null);
    setQuery("");
    setRelated([]);
    setUsedFallback(false);
  }

  return (
    <div className="flex flex-col gap-8">
      {view !== "lesson" ? (
        <Card tone="cyan">
          <ExplainSearch onSubmit={handleSubmit} busy={view === "searching"} />
        </Card>
      ) : null}

      {view === "searching" ? (
        <Card role="status" aria-live="polite" className="text-center">
          <span aria-hidden className="nova-animate-float inline-block text-4xl">
            🔎
          </span>
          <p className="mt-3 font-display text-h3 text-ink">
            Searching Nova&apos;s library…
          </p>
          <p className="mt-1 text-ink-muted">
            Looking for the best way to explain “{query}”.
          </p>
        </Card>
      ) : null}

      {view === "lesson" && concept ? (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-muted">
              {query ? (
                <>
                  You asked: <span className="font-semibold text-ink">“{query}”</span>
                </>
              ) : (
                "Here's your visual lesson"
              )}
            </p>
            {usedFallback ? (
              <Badge tone="warning" icon="🧠">
                General explainer
              </Badge>
            ) : (
              <Badge tone="success" icon="✓">
                Found in Nova&apos;s library
              </Badge>
            )}
          </div>

          {usedFallback ? (
            <p className="rounded-field bg-space-900/50 p-4 text-sm text-ink-muted ring-1 ring-border">
              That exact topic isn&apos;t in Nova&apos;s curated library yet, so
              here&apos;s a reliable way to break it down and understand it. Try a
              related subject term for a bespoke visual, or browse the catalog.
            </p>
          ) : null}

          <ExplainLesson key={concept.id} concept={concept} onExit={handleExit} />

          {related.length > 0 ? (
            <div>
              <p className="mb-2 text-sm font-semibold uppercase tracking-wide text-cyan-300">
                Related concepts
              </p>
              <div className="flex flex-wrap gap-2">
                {related.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => openConcept(r, false, r.title)}
                    className="rounded-pill bg-surface-raised px-3 py-1.5 text-sm font-medium text-ink-muted ring-1 ring-border transition hover:text-ink hover:ring-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    <span aria-hidden className="mr-1">
                      {r.icon}
                    </span>
                    {r.title}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {view === "browse" && showCatalog ? (
        <ExplainCatalog onPick={(c) => openConcept(c, false, c.title)} />
      ) : null}
    </div>
  );
}
