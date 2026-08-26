import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";

export const metadata: Metadata = { title: "Privacy & data" };

const POINTS: { title: string; body: string }[] = [
  { title: "Nova is currently a local demo", body: "This build runs entirely in your browser to explore the experience. It is a demo-ready MVP, not a production product." },
  { title: "Your data stays in this browser", body: "Profiles, creations, and learning evidence are saved in this browser's local storage. Clearing your browser data removes them." },
  { title: "No server account exists", body: "There is no sign-in, no cloud account, and nothing is uploaded to a server." },
  { title: "No external analytics", body: "Nova does not send usage data to any analytics service." },
  { title: "No live AI", body: "The \"AI Artist\" and \"Nova's alternative\" are deterministic local simulators. Nothing is sent to an AI model." },
  { title: "Parent PIN is a local convenience", body: "The Parent Mode PIN is a local demo gate, stored only as a salted hash. It is not production security." },
  { title: "Public sharing is unavailable", body: "There are no public profiles, share links, feeds, followers, likes, or comments." },
  { title: "Export and deletion controls exist", body: "A parent can export one learner's data as a local JSON file, or delete a learner's data from this device (a name + PIN + confirmation is required)." },
  { title: "Guardian rules are product behaviour", body: "Requiring a parent/guardian for ages 12–17 is MVP product behaviour, not a claim of legal compliance." },
  { title: "Not for real sensitive data", body: "This demo is not ready to hold real, sensitive learner information." },
];

export default function PrivacyPage() {
  return (
    <PageContainer width="narrow">
      <PageHeader
        eyebrow="Privacy & data"
        title="How Nova handles your data"
        subtitle="Plain-language summary for this demo. This is not legal advice or a final privacy policy."
        actions={<Badge tone="neutral">Local demo</Badge>}
      />

      <ul className="flex flex-col gap-3">
        {POINTS.map((p) => (
          <Card as="li" key={p.title}>
            <h2 className="font-display text-h3 text-ink">{p.title}</h2>
            <p className="mt-1 text-ink-muted">{p.body}</p>
          </Card>
        ))}
      </ul>

      <Card tone="purple" className="mt-6">
        <h2 className="font-display text-h3 text-ink">Before any real-world use</h2>
        <p className="mt-1 text-ink-muted">
          Production use would require legal, privacy, security, and child-safety
          review — including verified guardian consent, secure authentication,
          encrypted storage, jurisdiction-specific minor-privacy compliance, a
          data-retention policy, and a live-AI safety system. None of these are
          part of this demo.
        </p>
      </Card>

      <div className="mt-8 flex flex-wrap gap-3">
        <ButtonLink href="/home" variant="secondary">Back to home</ButtonLink>
        <ButtonLink href="/" variant="ghost">Landing</ButtonLink>
      </div>
    </PageContainer>
  );
}
