"use client";

import { useState } from "react";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";
import { OptionChip } from "@/components/setup/controls";
import { CreationCard, creationType, type CreationType } from "@/components/creations/CreationCard";
import { useAppState } from "@/lib/data/AppStateProvider";
import { computeThinkingPowers } from "@/lib/data/thinkingPowers";
import { AVATAR_EMOJI, type AvatarId } from "@/lib/data/constants";
import type { CreationArtifact } from "@/lib/data/types";

type Filter = "all" | "creatures" | "posters" | "adventures";
type Sort = "newest" | "oldest";
const SEARCH_THRESHOLD = 4;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "creatures", label: "Creatures" },
  { value: "posters", label: "Posters" },
  { value: "adventures", label: "Adventures" },
];

function matchesFilter(a: CreationArtifact, f: Filter): boolean {
  const t = creationType(a);
  if (f === "all") return true;
  if (f === "creatures") return t === "creature";
  if (f === "posters") return t === "poster";
  if (f === "adventures") return a.missionId === "moonlight-market-prompt-quest";
  return true;
}

const TYPE_TEXT: Record<CreationType, string> = {
  creature: "creature",
  poster: "poster",
  classifier: "ai model classifier",
  creation: "creation",
};

export default function CreationsPage() {
  const { state, hydrated } = useAppState();
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("newest");
  const [query, setQuery] = useState("");

  if (!hydrated) {
    return (
      <PageContainer>
        <div role="status" className="py-24 text-center text-ink-muted">
          <span className="font-display text-lg">Loading your creations…</span>
        </div>
      </PageContainer>
    );
  }

  const learner = state.learners.find((l) => l.id === state.activeLearnerId) ?? null;
  if (!learner) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <span aria-hidden="true" className="text-5xl">🎨</span>
          <h1 className="mt-4 text-h1 text-ink">Choose a learner</h1>
          <p className="mt-3 text-ink-muted">Creations belong to a learner profile.</p>
          <div className="mt-8"><ButtonLink href="/" leadingIcon="🧑‍🚀">Choose a profile</ButtonLink></div>
        </Card>
      </PageContainer>
    );
  }

  // Only this learner's artifacts (never another learner's).
  const mine = state.artifacts.filter((a) => a.learnerId === learner.id);
  const creatureCount = mine.filter((a) => creationType(a) === "creature").length;
  const posterCount = mine.filter((a) => creationType(a) === "poster").length;
  const showSearch = mine.length >= SEARCH_THRESHOLD;

  const q = query.trim().toLowerCase();
  const filtered = mine
    .filter((a) => matchesFilter(a, filter))
    .filter((a) => {
      if (!q || !showSearch) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        TYPE_TEXT[creationType(a)].includes(q) ||
        a.learnerContribution.toLowerCase().includes(q)
      );
    })
    .sort((a, b) =>
      sort === "newest"
        ? b.createdAt.localeCompare(a.createdAt)
        : a.createdAt.localeCompare(b.createdAt),
    );

  const powersFor = (a: CreationArtifact) =>
    computeThinkingPowers(
      state.evidence.filter((e) => e.learnerId === learner.id && e.missionId === a.missionId),
      learner.id,
    ).filter((p) => p.observationCount > 0);

  const hasFilters = filter !== "all" || sort !== "newest" || q.length > 0;
  const clearFilters = () => { setFilter("all"); setSort("newest"); setQuery(""); };

  return (
    <PageContainer>
      <PageHeader
        eyebrow="My Creations"
        title={`${learner.displayName}'s portfolio`}
        subtitle="Everything you've made — private to you."
        actions={
          <span aria-hidden="true" className="grid h-12 w-12 place-items-center rounded-pill bg-gradient-to-br from-cyan-400/30 to-purple-500/30 text-2xl ring-1 ring-border">
            {AVATAR_EMOJI[learner.avatarId as AvatarId] ?? "✨"}
          </span>
        }
      />

      {mine.length === 0 ? (
        <Card tone="cyan" className="text-center">
          <span aria-hidden="true" className="text-5xl">🎨</span>
          <p className="mt-3 text-ink">You haven&apos;t made anything yet.</p>
          <p className="mt-1 text-ink-muted">Start a mission and your creations appear here.</p>
          <div className="mt-6"><ButtonLink href="/missions" variant="secondary">Explore missions</ButtonLink></div>
        </Card>
      ) : (
        <>
          {/* Counts */}
          <div className="mb-5 flex flex-wrap gap-2">
            <Badge tone="neutral">{mine.length} total</Badge>
            <Badge tone="cyan">{creatureCount} creatures</Badge>
            <Badge tone="purple">{posterCount} posters</Badge>
          </div>

          {/* Controls */}
          <Card className="mb-6">
            <div className="flex flex-col gap-4">
              {showSearch ? (
                <TextField
                  label="Search your creations"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by title, type, or what you made"
                />
              ) : null}
              <fieldset>
                <legend className="mb-2 font-display font-semibold text-ink">Type</legend>
                <div className="flex flex-wrap gap-2">
                  {FILTERS.map((f) => (
                    <OptionChip key={f.value} selected={filter === f.value} onToggle={() => setFilter(f.value)}>{f.label}</OptionChip>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend className="mb-2 font-display font-semibold text-ink">Sort</legend>
                <div className="flex flex-wrap gap-2">
                  <OptionChip selected={sort === "newest"} onToggle={() => setSort("newest")}>Newest first</OptionChip>
                  <OptionChip selected={sort === "oldest"} onToggle={() => setSort("oldest")}>Oldest first</OptionChip>
                </div>
              </fieldset>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-ink-muted" aria-live="polite">
                  {filtered.length} {filtered.length === 1 ? "result" : "results"}
                </p>
                {hasFilters ? <Button variant="ghost" size="sm" onClick={clearFilters}>Clear filters</Button> : null}
              </div>
            </div>
          </Card>

          {filtered.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((a) => (
                <CreationCard key={a.id} artifact={a} thinkingPowers={powersFor(a)} />
              ))}
            </ul>
          ) : (
            <Card tone="purple" className="text-center">
              <span aria-hidden="true" className="text-4xl">🔎</span>
              <p className="mt-3 text-ink">No creations match your filters.</p>
              <div className="mt-4"><Button variant="secondary" onClick={clearFilters}>Clear filters</Button></div>
            </Card>
          )}

          {/* Privacy status */}
          <Card className="mt-8">
            <h2 className="font-display text-h3 text-ink">This portfolio is private</h2>
            <ul className="mt-3 grid gap-2 sm:grid-cols-3 text-sm">
              <li className="flex items-center justify-between rounded-field bg-surface/70 p-3 ring-1 ring-border"><span className="text-ink">Public sharing</span><Badge tone="neutral">Off</Badge></li>
              <li className="flex items-center justify-between rounded-field bg-surface/70 p-3 ring-1 ring-border"><span className="text-ink">External sharing</span><Badge tone="neutral">Not available</Badge></li>
              <li className="flex items-center justify-between rounded-field bg-surface/70 p-3 ring-1 ring-border"><span className="text-ink">Public profile</span><Badge tone="neutral">Not available</Badge></li>
            </ul>
          </Card>
        </>
      )}
    </PageContainer>
  );
}
