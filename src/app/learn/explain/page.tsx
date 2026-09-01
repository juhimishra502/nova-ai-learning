import type { Metadata } from "next";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { Badge } from "@/components/ui/Badge";
import { ExplainExperience } from "@/components/explain/ExplainExperience";
import { EXPLAIN_CONCEPTS } from "@/lib/explain/concepts";
import { EXPLAIN_SUBJECTS } from "@/lib/explain/types";

export const metadata: Metadata = {
  title: "Explain Anything",
  description:
    "Type any maths, science, history, geography or AI concept and Nova teaches it with an interactive visual — all offline.",
};

export default function ExplainPage() {
  return (
    <PageContainer width="wide">
      <PageHeader
        eyebrow="Learn"
        title="Explain Anything"
        subtitle="Ask Nova about any concept and get a step-by-step visual lesson — predict, explore an interactive diagram, then check what you learned."
        actions={
          <Badge tone="purple" icon="📚">
            {EXPLAIN_CONCEPTS.length} concepts · {EXPLAIN_SUBJECTS.length} subjects
          </Badge>
        }
      />
      <ExplainExperience />
    </PageContainer>
  );
}
