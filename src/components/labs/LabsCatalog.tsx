"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { searchConcepts } from "@/lib/explain/search";

/** A focused launcher for reviewed visual labs. The long topic catalog is
 * intentionally hidden so learners can begin with their own question. */
export function LabsCatalog() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");

  function openBestMatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;

    const match = searchConcepts(trimmed).best;
    if (!match) {
      setMessage("Nova does not have a reviewed visual lab for that yet. Try a broader concept or ask Nova.");
      return;
    }

    setMessage("");
    router.push(`/labs/${match.id}`);
  }

  return (
    <Card tone="cyan">
      <form onSubmit={openBestMatch}>
        <label htmlFor="lab-concept" className="block">
          <span className="font-display text-lg font-semibold text-ink">
            What do you want to understand?
          </span>
          <span className="mt-1 block text-sm text-ink-muted">
            Type a concept and Nova will open the closest reviewed visual lab.
          </span>
        </label>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            id="lab-concept"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (message) setMessage("");
            }}
            placeholder="Try fractions, gravity, AI concepts…"
            className="min-h-touch flex-1 rounded-field bg-space-900/75 px-4 text-lg text-ink ring-1 ring-border placeholder:text-ink-faint focus-visible:ring-2 focus-visible:ring-focus"
          />
          <Button type="submit" disabled={query.trim().length === 0} trailingIcon="→">
            Open visual lab
          </Button>
        </div>

        {message ? (
          <p className="mt-3 text-sm font-medium text-warning" role="alert">
            {message}
          </p>
        ) : null}
      </form>
    </Card>
  );
}
