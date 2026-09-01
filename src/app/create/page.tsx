import type { Metadata } from "next";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageContainer, PageHeader } from "@/components/ui/PageContainer";
import { CinematicOptionArt } from "@/components/visuals/CinematicOptionArt";

export const metadata: Metadata = {
  title: "Build",
  description: "Choose an AI or creative building studio in Nova.",
};

const STUDIOS = [
  {
    href: "/create/ai-classifier",
    image: "/experience/build-classifier.jpg",
    badge: "Start here",
    title: "AI Classifier Studio",
    body: "Teach a small AI with examples, inspect its patterns, test its predictions and improve its mistakes.",
    skills: ["Training data", "Classification", "Testing", "Bias and limits"],
    action: "Build your first AI",
    tone: "cyan" as const,
  },
  {
    href: "/create/world-builder",
    image: "/experience/build-world.jpg",
    badge: "Creative studio",
    title: "3D World Builder",
    body: "Design characters, a world and a story while Nova reveals how each part is assembled.",
    skills: ["Character design", "3D thinking", "Story logic", "Iteration"],
    action: "Create a 3D world",
    tone: "purple" as const,
  },
];

export default function BuildPage() {
  return (
    <PageContainer width="wide">
      <PageHeader
        eyebrow="Build"
        title="Make something that works"
        subtitle="Start from zero. Pick a studio, make the important choices yourself, and learn how the technology works while you build."
      />

      <section aria-label="Build studios" className="grid gap-5 lg:grid-cols-2">
        {STUDIOS.map((studio) => (
          <Card key={studio.href} tone={studio.tone} padded={false} className="group h-full overflow-hidden">
            <CinematicOptionArt src={studio.image} className="min-h-[31rem] rounded-card">
              <div className="flex min-h-[31rem] flex-col justify-between p-6 sm:p-8">
                <div className="flex justify-end">
                  <Badge tone={studio.tone}>{studio.badge}</Badge>
                </div>

                <div className="max-w-md">
                  <p className="text-[0.62rem] font-bold uppercase tracking-[0.18em] text-cyan-300">
                    Nova build studio
                  </p>
                  <h2 className="mt-2 font-display text-h2 text-white">{studio.title}</h2>
                  <p className="mt-2 text-white/76">{studio.body}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    {studio.skills.map((skill) => (
                      <Badge key={skill} tone="neutral">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                  <div className="pt-6">
                    <ButtonLink href={studio.href} trailingIcon="→">
                      {studio.action}
                    </ButtonLink>
                  </div>
                </div>
              </div>
            </CinematicOptionArt>
          </Card>
        ))}
      </section>
    </PageContainer>
  );
}
