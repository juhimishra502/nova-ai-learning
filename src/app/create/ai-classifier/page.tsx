import type { Metadata } from "next";
import { ClassifierStudio } from "@/components/ai-classifier/ClassifierStudio";
import { Badge } from "@/components/ui/Badge";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";

export const metadata: Metadata = {
  title: "AI Classifier Studio",
  description:
    "Build a first explainable AI classifier by choosing a problem, labelling examples, testing predictions and improving the model.",
};

export default function AiClassifierPage() {
  return (
    <PageContainer width="wide">
      <PageHeader
        eyebrow="Build"
        title="Build your first AI"
        subtitle="You make the decisions. Nova helps you turn labelled examples into a small model you can inspect, test and improve."
        actions={
          <Badge tone="success" icon="🔎">
            Local and explainable
          </Badge>
        }
      />
      <ClassifierStudio />
    </PageContainer>
  );
}
