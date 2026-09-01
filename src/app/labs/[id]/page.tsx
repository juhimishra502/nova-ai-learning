"use client";

import { useParams, useRouter } from "next/navigation";
import { ExplainLesson } from "@/components/explain/ExplainLesson";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { EXPLAIN_CONCEPTS } from "@/lib/explain/concepts";
import { boardsLabel, classLabel } from "@/lib/explain/grades";

export default function LabPage() {
  const params = useParams();
  const router = useRouter();
  const id = String(params.id);
  const concept = EXPLAIN_CONCEPTS.find((item) => item.id === id);

  if (!concept) {
    return (
      <PageContainer width="narrow">
        <Card tone="cyan" className="text-center">
          <span aria-hidden className="text-5xl">🧭</span>
          <h1 className="mt-4 text-h1 text-ink">Lab not found</h1>
          <p className="mt-2 text-ink-muted">Choose a reviewed concept from the AI Labs library.</p>
          <ButtonLink href="/labs" className="mt-5">Browse AI Labs</ButtonLink>
        </Card>
      </PageContainer>
    );
  }

  return (
    <PageContainer width="wide">
      <PageHeader
        eyebrow={`${concept.subject} visual lab`}
        title={concept.title}
        subtitle={concept.whyItMatters}
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge tone="purple">{classLabel(concept.classMin, concept.classMax)}</Badge>
            <Badge tone="neutral">{boardsLabel(concept.boards)}</Badge>
          </div>
        }
      />
      <ExplainLesson concept={concept} onExit={() => router.push("/labs")} />
    </PageContainer>
  );
}
