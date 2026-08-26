/**
 * Mission-content catalog types (Chunk 4).
 *
 * Content is kept separate from React components. A mission holds ONE learning
 * objective and ONE mission policy (the creativity safeguards), plus three
 * *presentation* variants (Discovery / Studio / Maker Lab). Variants change
 * wording and visuals only — never the objective, the policy, or the
 * conceptual quality. Age selects the variant; it is never an ability score.
 */
import type {
  ExperienceLevel,
  LearningDomain,
  PresentationBand,
  ProjectFormat,
} from "@/lib/data/constants";
import type { MissionPolicy } from "@/lib/data/types";

export type MissionAvailability = "available" | "coming-soon";

/** Visual motif — rendered locally as SVG/CSS (no remote images). */
export type MissionMotif =
  | "creature"
  | "market"
  | "detective"
  | "chatbot"
  | "data"
  | "game";

export interface MissionVisualTheme {
  motif: MissionMotif;
  /** Emoji used as a lightweight, decorative focal icon. */
  icon: string;
  /** Tailwind color tokens for the local gradient artwork. */
  gradientFrom: string;
  gradientTo: string;
  accent: "cyan" | "purple";
}

/** One presentation variant. Same objective + policy across all three. */
export interface MissionVariantContent {
  displayTitle: string;
  shortDescription: string;
  challengeBrief: string;
  learningPromise: string;
  ctaLabel: string;
  /** Named visual treatment for this band (spotlight / cinematic / schematic). */
  visualTreatment: "spotlight" | "cinematic" | "schematic";
  estimatedTimeLabel: string;
}

/** How each experience level enters the mission (an entry path, NOT ability). */
export type EntryPath = "guided-start" | "standard-start" | "open-start";

export interface RecommendationMeta {
  /** Free-text interest tags this mission speaks to (matched to learner). */
  interestTags: string[];
  /** Which entry path each experience level uses. Presentation, not ability. */
  experienceEntry: Record<ExperienceLevel, EntryPath>;
  /** Tags marking this as a good "try something new" pick for some learners. */
  noveltyTags: string[];
}

export interface MissionContent {
  id: string;
  learningObjective: string;
  primaryDomain: LearningDomain;
  secondaryDomains: LearningDomain[];
  supportedFormats: ProjectFormat[];
  interestTags: string[];
  estimatedMinutes: number;
  policy: MissionPolicy;
  availability: MissionAvailability;
  /** Whether the mission is actually playable yet. All false in Chunk 4. */
  functional: boolean;
  route: string;
  variants: Record<PresentationBand, MissionVariantContent>;
  visualTheme: MissionVisualTheme;
  recommendation: RecommendationMeta;
}
