/**
 * Eight demo learners — test personas only.
 *
 * These are fictional people with fictional data, used to exercise the model
 * and seed a demo. They are NOT permanent categories: a real learner is never
 * assigned to one of these buckets. Every persona uses a stable id and a fixed
 * createdAt so the demo state is deterministic.
 */
import { AVATARS } from "./constants";
import type { AppState, LearnerProfile, ParentProfile } from "./types";
import { createLearnerProfile, type CreateLearnerInput } from "./factories";
import { initialAppState } from "./schema";

const DEMO_PARENT_ID = "demo-parent-1";
const FIXED_DATE = "2026-01-01T09:00:00.000Z";

const PERSONA_INPUTS: CreateLearnerInput[] = [
  {
    id: "demo-learner-1",
    displayName: "Aanya",
    age: 12,
    schoolClass: "Year 7",
    interests: ["animals", "drawing"],
    preferredProjectFormats: ["images-video", "stories-comics"],
    experience: { aiExperience: "none", codingExperience: "none" },
    preferences: { brainstormStyle: "visual", readingSupport: false, dailyGoalMinutes: 10 },
    accessibility: { visualInstructions: true },
    confidence: "getting-there",
    defaultSupportLevel: "guided",
  },
  {
    id: "demo-learner-2",
    displayName: "Diego",
    age: 13,
    schoolClass: "Year 8",
    interests: ["games", "space"],
    preferredProjectFormats: ["games"],
    experience: { aiExperience: "beginner", codingExperience: "beginner" },
    preferences: { brainstormStyle: "hands-on", readingSupport: false, dailyGoalMinutes: 15 },
    confidence: "getting-there",
    defaultSupportLevel: "standard",
  },
  {
    id: "demo-learner-3",
    displayName: "Mei",
    age: 14,
    schoolClass: "Year 9",
    interests: ["stories", "characters"],
    preferredProjectFormats: ["stories-comics", "chatbots"],
    experience: { aiExperience: "beginner", codingExperience: "none" },
    preferences: { brainstormStyle: "creative", readingSupport: false, dailyGoalMinutes: 20 },
    confidence: "confident",
    defaultSupportLevel: "standard",
  },
  {
    id: "demo-learner-4",
    displayName: "Sam",
    age: 14,
    schoolClass: "Year 9",
    interests: ["puzzles", "logic"],
    preferredProjectFormats: ["games", "data-projects"],
    experience: { aiExperience: "beginner", codingExperience: "beginner" },
    preferences: { brainstormStyle: "logical", readingSupport: false, dailyGoalMinutes: 20 },
    confidence: "confident",
    defaultSupportLevel: "standard",
  },
  {
    id: "demo-learner-5",
    displayName: "Leah",
    age: 15,
    schoolClass: "Year 10",
    interests: ["music", "art"],
    preferredProjectFormats: ["music", "images-video"],
    experience: { aiExperience: "beginner", codingExperience: "none" },
    // Reading support + visual instructions ON; conceptual difficulty kept
    // standard (support level unchanged).
    accessibility: { reducedReadingDensity: true, visualInstructions: true },
    preferences: { brainstormStyle: "visual", readingSupport: true, dailyGoalMinutes: 15 },
    supportRequirements: ["reading-support"],
    confidence: "getting-there",
    defaultSupportLevel: "standard",
  },
  {
    id: "demo-learner-6",
    displayName: "Noah",
    age: 16,
    schoolClass: "Year 11",
    interests: ["comics", "music"],
    preferredProjectFormats: ["stories-comics", "websites"],
    experience: { aiExperience: "intermediate", codingExperience: "beginner" },
    // Low confidence -> progressive hints + private feedback (support needs,
    // not an ability rating).
    accessibility: { privateFeedback: true },
    preferences: { brainstormStyle: "creative", readingSupport: false, dailyGoalMinutes: 20 },
    supportRequirements: ["progressive-hints", "private-feedback"],
    confidence: "still-building",
    defaultSupportLevel: "guided",
  },
  {
    id: "demo-learner-7",
    displayName: "Priya",
    age: 17,
    schoolClass: "Year 12",
    interests: ["apis", "data", "automation"],
    preferredProjectFormats: ["data-projects", "websites", "chatbots"],
    experience: {
      aiExperience: "advanced",
      codingExperience: "advanced",
      priorProjectFormats: ["websites", "data-projects"],
    },
    preferences: { brainstormStyle: "logical", readingSupport: false, dailyGoalMinutes: 30 },
    confidence: "confident",
    defaultSupportLevel: "challenge",
  },
  {
    id: "demo-learner-8",
    displayName: "Marcus",
    age: 18,
    schoolClass: "Year 13",
    interests: ["portfolio", "startups", "real-world briefs"],
    preferredProjectFormats: ["social-impact", "websites", "data-projects"],
    experience: {
      aiExperience: "advanced",
      codingExperience: "intermediate",
      priorProjectFormats: ["websites"],
    },
    preferences: { brainstormStyle: "logical", readingSupport: false, dailyGoalMinutes: 30 },
    confidence: "confident",
    defaultSupportLevel: "challenge",
  },
];

/** Build the eight demo LearnerProfiles (deterministic). */
export function buildDemoLearners(): LearnerProfile[] {
  return PERSONA_INPUTS.map((input, i) =>
    createLearnerProfile({
      ...input,
      avatarId: input.avatarId ?? AVATARS[i % AVATARS.length],
      parentId: DEMO_PARENT_ID,
      createdAt: FIXED_DATE,
    }),
  );
}

function buildDemoParent(learners: LearnerProfile[]): ParentProfile {
  return {
    id: DEMO_PARENT_ID,
    displayName: "Demo Parent",
    learnerIds: learners.map((l) => l.id),
    createdAt: FIXED_DATE,
    updatedAt: FIXED_DATE,
  };
}

/** A full, valid AppState seeded with the demo parent + eight learners. */
export function seedDemoState(): AppState {
  const learners = buildDemoLearners();
  return {
    ...initialAppState(),
    parents: [buildDemoParent(learners)],
    learners,
    activeLearnerId: learners[0].id,
  };
}
