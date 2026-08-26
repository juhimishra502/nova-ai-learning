/**
 * The Nova mission catalog. Content only — no React here.
 *
 * Every mission enforces the full creativity safeguards (idea before AI,
 * commitment, comparison, judgment, testing, reflection, and clear separation
 * of learner vs AI contributions) via `defaultMissionPolicy()`. The three
 * variants differ in presentation, never in objective or policy.
 */
import { defaultMissionPolicy } from "@/lib/data/factories";
import type { ExperienceLevel } from "@/lib/data/constants";
import type { EntryPath, MissionContent } from "./types";

/** Standard experience → entry-path map. Experience picks scaffolding, not
 *  ability: newer learners get a more guided start, experienced learners a
 *  more open one. Reused by every mission. */
const STANDARD_ENTRY: Record<ExperienceLevel, EntryPath> = {
  none: "guided-start",
  beginner: "guided-start",
  intermediate: "standard-start",
  advanced: "open-start",
};

export const MISSIONS: MissionContent[] = [
  {
    id: "frostclaw-creature-lab",
    learningObjective:
      "Design an original creature and judge how an AI suggestion compares to your own idea.",
    primaryDomain: "creative-building",
    secondaryDomains: ["output-evaluation"],
    supportedFormats: ["images-video", "stories-comics", "games"],
    interestTags: ["animals", "art", "games", "space", "creatures"],
    estimatedMinutes: 20,
    policy: defaultMissionPolicy(),
    availability: "available",
    functional: true,
    route: "/create/frostclaw",
    visualTheme: {
      motif: "creature",
      icon: "❄️",
      gradientFrom: "from-cyan-500/40",
      gradientTo: "to-purple-600/40",
      accent: "cyan",
    },
    recommendation: {
      interestTags: ["animals", "art", "games", "space"],
      experienceEntry: STANDARD_ENTRY,
      noveltyTags: ["creative-building"],
    },
    variants: {
      discovery: {
        displayTitle: "Frostclaw Creature Lab",
        shortDescription:
          "Invent a creature that can live on the icy planet Glacia. Draw your own idea first, then see what Nova's AI suggests.",
        challengeBrief:
          "Design a creature for a freezing world. You go first — Nova helps after.",
        learningPromise: "You'll learn to trust your own ideas before AI helps.",
        ctaLabel: "Start creating",
        visualTreatment: "spotlight",
        estimatedTimeLabel: "About 15 min",
      },
      studio: {
        displayTitle: "Frostclaw: Creature Design Studio",
        shortDescription:
          "Design a survivor for Planet Glacia, then compare your concept with an AI version and decide what to keep.",
        challengeBrief:
          "Build a creature concept, weigh it against an AI take, and defend your choices.",
        learningPromise:
          "Practice comparing your work with AI and making the call.",
        ctaLabel: "Enter the studio",
        visualTreatment: "cinematic",
        estimatedTimeLabel: "20–30 min",
      },
      "maker-lab": {
        displayTitle: "Frostclaw — Creature Concept Brief",
        shortDescription:
          "Produce a portfolio-ready creature concept for an extreme environment; critique an AI-generated alternative and justify your design decisions.",
        challengeBrief:
          "Deliver an original concept and a written critique of the AI alternative.",
        learningPromise:
          "Build evidence of original design thinking and AI evaluation.",
        ctaLabel: "Open brief",
        visualTreatment: "schematic",
        estimatedTimeLabel: "30–45 min · portfolio",
      },
    },
  },
  {
    id: "moonlight-market-prompt-quest",
    learningObjective:
      "Write clearer instructions so an AI produces the result you actually intended.",
    primaryDomain: "prompt-design",
    secondaryDomains: ["project-communication"],
    supportedFormats: ["images-video", "stories-comics"],
    interestTags: ["art", "stories", "music", "markets", "design"],
    estimatedMinutes: 20,
    policy: defaultMissionPolicy(),
    availability: "available",
    functional: true,
    route: "/adventures/prompt-quest",
    visualTheme: {
      motif: "market",
      icon: "🌙",
      gradientFrom: "from-purple-500/40",
      gradientTo: "to-cyan-500/30",
      accent: "purple",
    },
    recommendation: {
      interestTags: ["art", "stories", "music", "design"],
      experienceEntry: STANDARD_ENTRY,
      noveltyTags: ["prompt-design"],
    },
    variants: {
      discovery: {
        displayTitle: "Moonlight Market Prompt Quest",
        shortDescription:
          "Help the AI Artist make a poster for the Moonlight Market. Try a prompt, see what's missing, then make it clearer.",
        challengeBrief: "Make a poster prompt clearer, step by step.",
        learningPromise: "You'll learn how clearer words get better AI results.",
        ctaLabel: "Start the quest",
        visualTreatment: "spotlight",
        estimatedTimeLabel: "About 15 min",
      },
      studio: {
        displayTitle: "Prompt Quest: Moonlight Market",
        shortDescription:
          "Craft a poster brief for an AI artist, spot what a vague prompt misses, and iterate toward the image you imagined.",
        challengeBrief: "Iterate a prompt until the AI output matches your vision.",
        learningPromise: "Practice a What + Context + Style prompting framework.",
        ctaLabel: "Enter the studio",
        visualTreatment: "cinematic",
        estimatedTimeLabel: "20–30 min",
      },
      "maker-lab": {
        displayTitle: "Prompt Engineering — Moonlight Market",
        shortDescription:
          "Engineer a structured prompt spec for a generated poster, evaluate output fidelity, and document the iterations that improved it.",
        challengeBrief:
          "Specify, evaluate, and iterate a prompt; document what changed and why.",
        learningPromise: "Build a repeatable prompt-design method you can reuse.",
        ctaLabel: "Open brief",
        visualTreatment: "schematic",
        estimatedTimeLabel: "30–45 min · portfolio",
      },
    },
  },
  {
    id: "ai-myth-detective",
    learningObjective:
      "Test an AI claim against evidence and decide whether to trust it.",
    primaryDomain: "output-evaluation",
    secondaryDomains: ["responsible-ai"],
    supportedFormats: ["data-projects", "social-impact", "websites"],
    interestTags: ["science", "technology", "social impact", "news", "mystery"],
    estimatedMinutes: 25,
    policy: defaultMissionPolicy(),
    availability: "coming-soon",
    functional: false,
    route: "/adventures/myth-detective",
    visualTheme: {
      motif: "detective",
      icon: "🔎",
      gradientFrom: "from-cyan-500/30",
      gradientTo: "to-purple-500/40",
      accent: "cyan",
    },
    recommendation: {
      interestTags: ["science", "technology", "social impact", "mystery"],
      experienceEntry: STANDARD_ENTRY,
      noveltyTags: ["output-evaluation", "responsible-ai"],
    },
    variants: {
      discovery: {
        displayTitle: "AI Myth Detective",
        shortDescription:
          "An AI says something surprising. Be a detective: check if it's really true before you believe it.",
        challengeBrief: "Catch an AI claim that doesn't hold up.",
        learningPromise: "You'll learn to question AI instead of just trusting it.",
        ctaLabel: "Start investigating",
        visualTreatment: "spotlight",
        estimatedTimeLabel: "About 15 min",
      },
      studio: {
        displayTitle: "AI Myth Detective: Case Files",
        shortDescription:
          "Investigate an AI-generated claim, gather evidence for and against, and reach your own verdict.",
        challengeBrief: "Weigh the evidence and rule on an AI claim.",
        learningPromise: "Practice evaluating AI output with real evidence.",
        ctaLabel: "Open the case",
        visualTreatment: "cinematic",
        estimatedTimeLabel: "20–30 min",
      },
      "maker-lab": {
        displayTitle: "Claim Verification — AI Output Audit",
        shortDescription:
          "Audit an AI-generated claim: source-check it, document your reasoning, and publish a defensible verdict with citations.",
        challengeBrief: "Produce a sourced verification write-up of an AI claim.",
        learningPromise: "Build evidence of rigorous AI-output evaluation.",
        ctaLabel: "Open brief",
        visualTreatment: "schematic",
        estimatedTimeLabel: "30–45 min · portfolio",
      },
    },
  },
  {
    id: "build-a-helpful-chatbot",
    learningObjective:
      "Plan a chatbot's purpose and instructions before any AI writes a reply.",
    primaryDomain: "ai-awareness",
    secondaryDomains: ["prompt-design"],
    supportedFormats: ["chatbots", "websites"],
    interestTags: ["technology", "games", "business", "helping", "coding"],
    estimatedMinutes: 25,
    policy: defaultMissionPolicy(),
    availability: "coming-soon",
    functional: false,
    route: "/create/chatbot",
    visualTheme: {
      motif: "chatbot",
      icon: "💬",
      gradientFrom: "from-cyan-400/40",
      gradientTo: "to-purple-500/30",
      accent: "cyan",
    },
    recommendation: {
      interestTags: ["technology", "games", "business", "coding"],
      experienceEntry: STANDARD_ENTRY,
      noveltyTags: ["ai-awareness"],
    },
    variants: {
      discovery: {
        displayTitle: "Build a Helpful Chatbot",
        shortDescription:
          "Design a friendly helper bot. Decide what it's for and how it should answer before the AI takes over.",
        challengeBrief: "Plan a helper bot's job and its rules.",
        learningPromise: "You'll learn what makes an AI helper actually helpful.",
        ctaLabel: "Start building",
        visualTreatment: "spotlight",
        estimatedTimeLabel: "About 15 min",
      },
      studio: {
        displayTitle: "Chatbot Studio: Design a Helper",
        shortDescription:
          "Define a chatbot's purpose, voice, and guardrails, then compare your plan with an AI's version.",
        challengeBrief: "Design a helper bot and defend your guardrails.",
        learningPromise: "Practice turning a goal into clear AI instructions.",
        ctaLabel: "Enter the studio",
        visualTreatment: "cinematic",
        estimatedTimeLabel: "20–30 min",
      },
      "maker-lab": {
        displayTitle: "Conversational Agent — Design Spec",
        shortDescription:
          "Specify a chatbot's purpose, system instructions, and failure handling; evaluate an AI draft against your spec.",
        challengeBrief: "Write a chatbot design spec and critique an AI draft.",
        learningPromise: "Build a reusable spec-first approach to AI systems.",
        ctaLabel: "Open brief",
        visualTreatment: "schematic",
        estimatedTimeLabel: "30–45 min · portfolio",
      },
    },
  },
  {
    id: "eco-data-lab",
    learningObjective:
      "Read a small dataset, form your own conclusion, and check AI's take against it.",
    primaryDomain: "data-literacy",
    secondaryDomains: ["responsible-ai"],
    supportedFormats: ["data-projects", "social-impact"],
    interestTags: ["environment", "science", "social impact", "data", "climate"],
    estimatedMinutes: 30,
    policy: defaultMissionPolicy(),
    availability: "coming-soon",
    functional: false,
    route: "/create/eco-data-lab",
    visualTheme: {
      motif: "data",
      icon: "🌱",
      gradientFrom: "from-cyan-500/30",
      gradientTo: "to-purple-600/40",
      accent: "cyan",
    },
    recommendation: {
      interestTags: ["environment", "science", "social impact", "data"],
      experienceEntry: STANDARD_ENTRY,
      noveltyTags: ["data-literacy"],
    },
    variants: {
      discovery: {
        displayTitle: "Eco Data Lab",
        shortDescription:
          "Look at real numbers about the planet. Make your own guess first, then see if the AI agrees.",
        challengeBrief: "Read a small chart and share what you notice.",
        learningPromise: "You'll learn to read data before letting AI explain it.",
        ctaLabel: "Start exploring",
        visualTreatment: "spotlight",
        estimatedTimeLabel: "About 15 min",
      },
      studio: {
        displayTitle: "Eco Data Lab: Investigate",
        shortDescription:
          "Explore an environmental dataset, draw your own conclusion, and test it against an AI summary.",
        challengeBrief: "Form a data-backed conclusion and check AI's version.",
        learningPromise: "Practice reading data and questioning AI summaries.",
        ctaLabel: "Enter the lab",
        visualTreatment: "cinematic",
        estimatedTimeLabel: "20–30 min",
      },
      "maker-lab": {
        displayTitle: "Environmental Data — Analysis Brief",
        shortDescription:
          "Analyze an environmental dataset, state a defensible finding, and audit an AI-generated interpretation for bias and error.",
        challengeBrief: "Publish a data finding and audit the AI interpretation.",
        learningPromise: "Build evidence of data literacy and responsible AI use.",
        ctaLabel: "Open brief",
        visualTreatment: "schematic",
        estimatedTimeLabel: "30–45 min · portfolio",
      },
    },
  },
  {
    id: "game-character-brain",
    learningObjective:
      "Design the logic for a game character's behavior and debug where it goes wrong.",
    primaryDomain: "logic-debugging",
    secondaryDomains: ["creative-building"],
    supportedFormats: ["games"],
    interestTags: ["games", "technology", "logic", "puzzles", "coding"],
    estimatedMinutes: 30,
    policy: defaultMissionPolicy(),
    availability: "coming-soon",
    functional: false,
    route: "/create/game-character-brain",
    visualTheme: {
      motif: "game",
      icon: "🎮",
      gradientFrom: "from-purple-500/40",
      gradientTo: "to-cyan-500/40",
      accent: "purple",
    },
    recommendation: {
      interestTags: ["games", "technology", "logic", "puzzles", "coding"],
      experienceEntry: STANDARD_ENTRY,
      noveltyTags: ["logic-debugging"],
    },
    variants: {
      discovery: {
        displayTitle: "Game Character Brain",
        shortDescription:
          "Give a game character simple rules to follow. Test it, find the bug, and fix it your way.",
        challengeBrief: "Make a character's rules, then squash a bug.",
        learningPromise: "You'll learn how rules and logic make games work.",
        ctaLabel: "Start building",
        visualTreatment: "spotlight",
        estimatedTimeLabel: "About 15 min",
      },
      studio: {
        displayTitle: "Game Character Brain: Logic Studio",
        shortDescription:
          "Design behavior rules for a character, test edge cases, and debug what an AI suggestion gets wrong.",
        challengeBrief: "Build character logic and out-debug the AI.",
        learningPromise: "Practice logical thinking and careful debugging.",
        ctaLabel: "Enter the studio",
        visualTreatment: "cinematic",
        estimatedTimeLabel: "20–30 min",
      },
      "maker-lab": {
        displayTitle: "Character AI — Behavior Logic Brief",
        shortDescription:
          "Specify a character's decision logic, write test cases, and debug an AI-proposed implementation with an optional code path.",
        challengeBrief: "Design, test, and debug character logic; code path optional.",
        learningPromise: "Build evidence of logical design and debugging.",
        ctaLabel: "Open brief",
        visualTreatment: "schematic",
        estimatedTimeLabel: "30–45 min · portfolio",
      },
    },
  },
];

/** Look up a mission by id. */
export function getMission(id: string): MissionContent | undefined {
  return MISSIONS.find((m) => m.id === id);
}

/** A mission is playable only when it is available AND functional. In Chunk 4
 *  nothing is functional yet, so available missions are "Preview" only. */
export function isPlayable(mission: MissionContent): boolean {
  return mission.availability === "available" && mission.functional;
}
