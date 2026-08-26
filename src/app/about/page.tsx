import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { APP_VERSION, RELEASE_TYPE, FEATURE_STATUS } from "@/lib/version";
import { ALL_MISSIONS } from "@/lib/curriculum/registry";
import { MIN_AGE, MAX_AGE } from "@/lib/data/constants";

export const metadata: Metadata = { title: "About Nova" };

const AVAILABLE = ALL_MISSIONS.filter((m) => m.status === "available");

export default function AboutPage() {
  const status: { label: string; value: string; tone: "success" | "neutral" | "warning" }[] = [
    { label: "Data mode", value: "Local (this browser only)", tone: "success" },
    { label: "Live AI", value: FEATURE_STATUS.liveAi, tone: "neutral" },
    { label: "Cloud storage", value: FEATURE_STATUS.cloud, tone: "neutral" },
    { label: "External analytics", value: FEATURE_STATUS.externalAnalytics, tone: "neutral" },
  ];

  return (
    <PageContainer width="narrow">
      <PageHeader
        eyebrow="About"
        title="Nova"
        subtitle={`Creative missions for practicing AI concepts, for learners aged ${MIN_AGE}–${MAX_AGE}.`}
      />

      <Card className="mb-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-ink-muted">Version</span>
          <Badge tone="neutral">{APP_VERSION} · {RELEASE_TYPE}</Badge>
        </div>
        <p className="mt-2 text-sm text-ink-muted">
          Nova provides creative missions for practicing AI concepts. It does not measure intelligence, assign grades,
          or make outcome guarantees.
        </p>
      </Card>

      <Card className="mb-4">
        <h2 className="font-display text-h3 text-ink">Current status</h2>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {status.map((s) => (
            <li key={s.label} className="flex items-center justify-between rounded-field bg-surface/70 p-3 text-sm ring-1 ring-border">
              <span className="text-ink">{s.label}</span>
              <Badge tone={s.tone}>{s.value}</Badge>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mb-4">
        <h2 className="font-display text-h3 text-ink">Available missions</h2>
        <ul className="mt-2 list-disc pl-5 text-ink-muted">
          {AVAILABLE.map((m) => (
            <li key={m.missionId} className="text-ink">{m.presentationVariants.studio.title}</li>
          ))}
        </ul>
      </Card>

      <Card className="mb-4">
        <h2 className="font-display text-h3 text-ink">Current limitations</h2>
        <ul className="mt-2 list-disc pl-5 text-ink-muted">
          <li>Data lives only in this browser and is not encrypted account storage.</li>
          <li>The Parent Mode PIN provides casual separation on this device, not secure authentication.</li>
          <li>Live AI and cloud accounts are disabled and unverified.</li>
          <li>Local problem reports do not reach a staffed support team.</li>
          <li>Nova is not a person and can make mistakes.</li>
        </ul>
      </Card>

      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/safety">Safety</ButtonLink>
        <ButtonLink href="/privacy" variant="secondary">Privacy</ButtonLink>
        <ButtonLink href="/settings/privacy" variant="secondary">Privacy settings</ButtonLink>
      </div>
    </PageContainer>
  );
}
