"use client";

import { useMemo, useState } from "react";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Button, ButtonLink } from "@/components/ui/Button";
import { OptionChip } from "@/components/setup/controls";
import { MissionCard } from "@/components/missions/MissionCard";
import { useAppState } from "@/lib/data/AppStateProvider";
import { personalize } from "@/lib/data/personalize";
import { recommendMissions } from "@/lib/content/recommend";
import {
  INTEREST_EXAMPLES,
  LEARNING_DOMAINS,
  LEARNING_DOMAIN_LABELS,
  PROJECT_FORMATS,
  PROJECT_FORMAT_LABELS,
  type LearningDomain,
  type ProjectFormat,
} from "@/lib/data/constants";

export default function MissionsPage() {
  const { state, hydrated } = useAppState();

  const [formats, setFormats] = useState<ProjectFormat[]>([]);
  const [interests, setInterests] = useState<string[]>([]);
  const [domains, setDomains] = useState<LearningDomain[]>([]);

  const learner =
    state.learners.find((l) => l.id === state.activeLearnerId) ?? null;

  const decision = useMemo(
    () => (learner ? personalize({ learner, domain: "ai-awareness" }) : null),
    [learner],
  );

  const rec = useMemo(() => {
    if (!learner || !decision) return null;
    return recommendMissions({
      learner,
      decision,
      completedActivities: state.completedActivities,
      artifacts: state.artifacts,
      domainProgress: state.domainProgress,
      filters: { formats, interests, domains },
    });
  }, [
    learner,
    decision,
    state.completedActivities,
    state.artifacts,
    state.domainProgress,
    formats,
    interests,
    domains,
  ]);

  if (!hydrated) {
    return (
      <PageContainer>
        <div role="status" aria-live="polite" className="py-24 text-center text-ink-muted">
          <span aria-hidden="true" className="nova-animate-float block text-5xl">
            🧭
          </span>
          <span className="mt-4 block font-display text-lg">Loading missions…</span>
        </div>
      </PageContainer>
    );
  }

  if (!learner || !rec) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <span aria-hidden="true" className="text-5xl">🧭</span>
          <h1 className="mt-4 text-h1 text-ink">Choose a learner to explore</h1>
          <p className="mt-3 text-ink-muted">
            Missions are personalized, so pick who&apos;s exploring first.
          </p>
          <div className="mt-8">
            <ButtonLink href="/" leadingIcon="🧑‍🚀">Choose a profile</ButtonLink>
          </div>
        </Card>
      </PageContainer>
    );
  }

  const anyFilter = formats.length > 0 || interests.length > 0 || domains.length > 0;
  function clearFilters() {
    setFormats([]);
    setInterests([]);
    setDomains([]);
  }
  function toggle<T>(list: T[], v: T, set: (x: T[]) => void) {
    set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  }

  // CTAs reflect this learner's session state for each playable mission.
  const playable: Record<string, { href: string; start: string; cont: string }> = {
    "frostclaw-creature-lab": { href: "/create/frostclaw", start: "Start mission", cont: "Continue mission" },
    "moonlight-market-prompt-quest": { href: "/adventures/prompt-quest", start: "Start adventure", cont: "Continue adventure" },
  };
  const ctaFor = (missionId: string) => {
    const meta = playable[missionId];
    if (!meta) return undefined;
    const ms = state.sessions.filter((s) => s.learnerId === learner.id && s.missionId === missionId);
    const active = ms.some((s) => s.status === "in-progress");
    const completed = ms.some((s) => s.status === "completed");
    return { href: meta.href, label: active ? meta.cont : completed ? "Try again" : meta.start };
  };

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Explore"
        title="Mission explorer"
        subtitle="Browse the full catalog. Filters override the personalized order — your profile isn't changed."
      />

      <Card className="mb-6">
        <div className="flex flex-col gap-5">
          <FilterGroup label="Project format">
            {PROJECT_FORMATS.map((f) => (
              <OptionChip
                key={f}
                selected={formats.includes(f)}
                onToggle={() => toggle(formats, f, setFormats)}
              >
                {PROJECT_FORMAT_LABELS[f]}
              </OptionChip>
            ))}
          </FilterGroup>

          <FilterGroup label="Interest">
            {INTEREST_EXAMPLES.map((i) => (
              <OptionChip
                key={i}
                selected={interests.includes(i)}
                onToggle={() => toggle(interests, i, setInterests)}
              >
                {i}
              </OptionChip>
            ))}
          </FilterGroup>

          <FilterGroup label="Learning domain">
            {LEARNING_DOMAINS.map((d) => (
              <OptionChip
                key={d}
                selected={domains.includes(d)}
                onToggle={() => toggle(domains, d, setDomains)}
              >
                {LEARNING_DOMAIN_LABELS[d]}
              </OptionChip>
            ))}
          </FilterGroup>

          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-ink-muted" aria-live="polite">
              {rec.ranked.length}{" "}
              {rec.ranked.length === 1 ? "mission" : "missions"}
              {anyFilter ? " match your filters" : " in the catalog"}
            </p>
            {anyFilter ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {rec.ranked.length > 0 ? (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rec.ranked.map((r) => (
            <MissionCard key={r.mission.id} rec={r} cta={ctaFor(r.mission.id)} />
          ))}
        </ul>
      ) : (
        <Card tone="purple" className="text-center">
          <span aria-hidden="true" className="text-4xl">🔭</span>
          <p className="mt-3 text-ink">No missions match those filters.</p>
          <p className="mt-1 text-ink-muted">Try removing a filter to see more.</p>
          <div className="mt-5">
            <Button variant="secondary" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        </Card>
      )}
    </PageContainer>
  );
}

function FilterGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset>
      <legend className="mb-2 font-display font-semibold text-ink">
        {label}
      </legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}
