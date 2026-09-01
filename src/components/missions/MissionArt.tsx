"use client";

import Image from "next/image";
import type { PresentationBand } from "@/lib/data/constants";
import type { MissionMotif } from "@/lib/content/types";
import { cn } from "@/lib/cn";
import { useWorld } from "@/components/worlds/WorldProvider";

const MISSION_SCENES: Record<
  MissionMotif,
  {
    src: string;
    number: string;
    label: string;
    sequence: string;
    position: string;
    camera: string;
  }
> = {
  creature: {
    src: "/missions/frostclaw-creature-concept.png",
    number: "01",
    label: "Creature design",
    sequence: "Imagine · Adapt · Critique",
    position: "50% 48%",
    camera: "scale(1.045)",
  },
  market: {
    src: "/missions/moonlight-market-prompt.png",
    number: "02",
    label: "Prompt engineering",
    sequence: "Intent · Iterate · Refine",
    position: "50% 50%",
    camera: "scale(1.035)",
  },
  detective: {
    src: "/missions/claim-verification-audit.png",
    number: "03",
    label: "Evidence investigation",
    sequence: "Question · Source · Verdict",
    position: "50% 48%",
    camera: "scale(1.04)",
  },
  chatbot: {
    src: "/missions/conversational-agent-design.png",
    number: "04",
    label: "Agent design",
    sequence: "Purpose · Boundaries · Recovery",
    position: "50% 49%",
    camera: "scale(1.035)",
  },
  data: {
    src: "/missions/environmental-data-analysis.png",
    number: "05",
    label: "Environmental analysis",
    sequence: "Observe · Compare · Audit",
    position: "50% 50%",
    camera: "scale(1.035)",
  },
  game: {
    src: "/missions/character-ai-logic.png",
    number: "06",
    label: "Behavior logic",
    sequence: "Rules · Edge cases · Debug",
    position: "50% 51%",
    camera: "scale(1.04)",
  },
};

/**
 * A mission-specific cinematic frame. The artwork explains the intellectual
 * task; the learner's selected world supplies the surrounding color, light,
 * and atmosphere instead of replacing the mission's meaning.
 */
export function MissionArt({
  motif,
  band,
  className,
}: {
  motif: MissionMotif;
  band: PresentationBand;
  icon: string;
  gradientFrom: string;
  gradientTo: string;
  className?: string;
}) {
  const { world } = useWorld();
  const height =
    band === "discovery" ? "h-44" : band === "studio" ? "h-36" : "h-32";
  const scene = MISSION_SCENES[motif];

  return (
    <div
      aria-hidden="true"
      className={cn(
        "nova-mission-scene relative w-full overflow-hidden rounded-t-card bg-space-900",
        height,
        className,
      )}
    >
      <div
        className="nova-mission-camera absolute -inset-[2%] transition-transform duration-[1400ms] ease-[var(--ease-out)]"
        style={{ transform: scene.camera }}
      >
        <Image
          src={scene.src}
          alt=""
          fill
          sizes="(min-width: 768px) 520px, 100vw"
          className="nova-mission-scene-image object-cover transition duration-1000"
          style={{ objectPosition: scene.position }}
        />
      </div>

      <div className="nova-mission-world-grade absolute inset-0" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050712]/95 via-transparent to-black/25" />
      <div className="nova-mission-scene-light absolute inset-0" />

      <div className="absolute left-4 top-3 flex items-center gap-2">
        <span className="nova-mission-chapter rounded-full px-2.5 py-1 font-mono text-[0.55rem] font-bold tracking-[0.16em] text-white/90">
          NOVA / {scene.number}
        </span>
        <span className="text-[0.55rem] font-bold uppercase tracking-[0.16em] text-white/72">
          {scene.label}
        </span>
      </div>

      <div className="absolute inset-x-4 bottom-3 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="truncate text-[0.62rem] font-bold uppercase tracking-[0.16em] text-white/92">
            {scene.sequence}
          </p>
          <span className="mt-1 block text-[0.58rem] font-medium uppercase tracking-[0.12em] text-white/55">
            Presented in {world.name}
          </span>
        </div>

        <div className="nova-mission-timeline mb-1 flex shrink-0 items-center gap-1.5">
          <span className="h-1.5 w-5 rounded-full bg-primary shadow-[0_0_14px_var(--color-primary)]" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/46" />
          <span className="h-1.5 w-1.5 rounded-full bg-white/24" />
        </div>
      </div>
    </div>
  );
}
