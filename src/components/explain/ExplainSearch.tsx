"use client";

/**
 * The concept entry form: a kid types anything ("explain volcanoes"), and Nova
 * searches its local library in the background. Includes a few example prompts.
 */
import { useState } from "react";
import { TextField } from "@/components/ui/TextField";
import { Button } from "@/components/ui/Button";

const EXAMPLES = [
  "Explain volcanoes",
  "Photosynthesis",
  "Pythagoras' theorem",
  "The water cycle",
  "AI concepts",
  "World War 2 timeline",
  "Continents and oceans",
];

export function ExplainSearch({
  onSubmit,
  busy,
}: {
  onSubmit: (query: string) => void;
  busy: boolean;
}) {
  const [query, setQuery] = useState("");

  function submit() {
    const trimmed = query.trim();
    if (trimmed.length === 0) return;
    onSubmit(trimmed);
  }

  return (
    <div>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <TextField
            label="What would you like Nova to explain?"
            placeholder="Type any concept — e.g. gravity, AI concepts, fractions…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            hint="Maths · Science · History · Geography · AI & Technology — or anything else."
            autoComplete="off"
          />
        </div>
        <Button type="submit" disabled={busy || query.trim().length === 0} trailingIcon="🔎">
          {busy ? "Searching…" : "Explain it"}
        </Button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-ink-muted">Try:</span>
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            disabled={busy}
            onClick={() => {
              setQuery(example);
              onSubmit(example);
            }}
            className="rounded-pill bg-surface-raised px-3 py-1.5 text-sm font-medium text-ink-muted ring-1 ring-border transition hover:text-ink hover:ring-border-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
          >
            {example}
          </button>
        ))}
      </div>
    </div>
  );
}
