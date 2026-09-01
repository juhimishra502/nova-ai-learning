import type { Metadata } from "next";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { LabsCatalog } from "@/components/labs/LabsCatalog";
import { CinematicOptionArt } from "@/components/visuals/CinematicOptionArt";
import { EXPLAIN_CONCEPTS } from "@/lib/explain/concepts";

export const metadata: Metadata = {
  title: "AI Labs",
  description:
    "Interactive Class 5–12 visual labs for maths, science, history, geography and AI literacy.",
};

const LAB_LOOP = [
  { image: "/experience/lab-predict.jpg", title: "Predict", body: "Commit to an idea before Nova explains." },
  { image: "/experience/lab-experiment.jpg", title: "Experiment", body: "Change one variable and watch the model respond." },
  { image: "/experience/lab-explain.jpg", title: "Explain", body: "Connect the visual to the underlying concept." },
  { image: "/experience/lab-apply.jpg", title: "Apply", body: "Use the idea in a new, no-score challenge." },
];

export default function LabsPage() {
  return (
    <PageContainer width="wide">
      <PageHeader
        eyebrow="AI Labs"
        title="Learn by changing things"
        subtitle="Pick a syllabus concept, experiment with its visual model, and explain what happened. Every lab assumes you are starting from the beginning."
        actions={
          <Badge tone="success" icon="🧪">
            {EXPLAIN_CONCEPTS.length} reviewed labs
          </Badge>
        }
      />

      <section aria-label="How every lab works" className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {LAB_LOOP.map((step, index) => (
          <Card key={step.title} padded={false} className="group h-full overflow-hidden">
            <CinematicOptionArt src={step.image} className="h-60 rounded-card">
              <div className="flex h-full flex-col justify-between p-4">
                <span className="w-fit rounded-full border border-primary/45 bg-black/55 px-2.5 py-1 font-mono text-[0.58rem] font-bold tracking-[0.16em] text-white backdrop-blur-md">
                  STEP 0{index + 1}
                </span>
                <div>
                  <h2 className="font-display text-xl font-semibold text-white">{step.title}</h2>
                  <p className="mt-1 text-sm leading-relaxed text-white/74">{step.body}</p>
                </div>
              </div>
            </CinematicOptionArt>
          </Card>
        ))}
      </section>

      <Card tone="cyan" padded={false} className="group mb-8 overflow-hidden">
        <CinematicOptionArt src="/experience/build-classifier.jpg" className="min-h-[19rem] rounded-card">
          <div className="flex min-h-[19rem] max-w-2xl flex-col items-start justify-end p-6 sm:p-8">
            <Badge tone="success">Build · test · improve</Badge>
            <h2 className="mt-3 font-display text-h2 text-white">Ready to build your first AI?</h2>
            <p className="mt-2 text-white/74">
              Choose a real decision, label examples, train a transparent classifier, predict before the model answers, and fix one of its weak spots.
            </p>
            <ButtonLink href="/create/ai-classifier" trailingIcon="→" className="mt-5">
              Open AI Classifier Studio
            </ButtonLink>
          </div>
        </CinematicOptionArt>
      </Card>

      <LabsCatalog />
    </PageContainer>
  );
}
