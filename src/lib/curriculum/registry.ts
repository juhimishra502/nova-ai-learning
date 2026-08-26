/**
 * The versioned mission registry. Each entry carries one objective, three
 * presentation bands, three support levels, optional interest skins, an ordered
 * hint ladder (inspect -> clue -> explanation -> example), reflection prompts,
 * and explicit evidence rules. The registry is validated at build time
 * (see validate.ts and `npm run content:validate`).
 */
import type { PresentationBand, SupportLevel } from "@/lib/data/constants";
import type {
  InterestSkin,
  MissionPresentationVariant,
  MissionRegistryEntry,
  MissionSupportVariant,
} from "./types";

const ALL_SKINS: InterestSkin[] = [
  "neutral",
  "art-and-design",
  "games",
  "music",
  "nature",
  "space",
  "sport",
  "coding",
  "social-good",
];

/** Standard three-level support config. Guided/Challenge adjust scaffolding but
 *  never remove essential instructions or hand over the creative decision. */
function supportVariants(constraints: { challenge: string[] }): Record<SupportLevel, MissionSupportVariant> {
  return {
    guided: { level: "guided", stepSize: "small", automaticHints: true, extraConstraints: [], vocabularyHelp: true },
    standard: { level: "standard", stepSize: "normal", automaticHints: false, extraConstraints: [], vocabularyHelp: false },
    challenge: { level: "challenge", stepSize: "normal", automaticHints: false, extraConstraints: constraints.challenge, vocabularyHelp: false },
  };
}

function presentation(
  discovery: Omit<MissionPresentationVariant, "band" | "visualTreatment">,
  studio: Omit<MissionPresentationVariant, "band" | "visualTreatment">,
  makerLab: Omit<MissionPresentationVariant, "band" | "visualTreatment">,
): Record<PresentationBand, MissionPresentationVariant> {
  return {
    discovery: { band: "discovery", visualTreatment: "expedition", ...discovery },
    studio: { band: "studio", visualTreatment: "studio", ...studio },
    "maker-lab": { band: "maker-lab", visualTreatment: "lab", ...makerLab },
  };
}

export const MISSION_REGISTRY: Record<string, MissionRegistryEntry> = {
  frostclaw: {
    missionId: "frostclaw",
    contentVersion: 1,
    conceptIds: ["generation-and-iteration", "testing-ai-outputs", "creative-capstone"],
    learningObjective: "Design an original creature and improve it by testing and revising your own idea.",
    requiredLearnerActions: [
      "Create your own creature idea",
      "Predict how it survives",
      "Test it against challenges",
      "Revise your design",
      "Explain your final decision",
    ],
    presentationVariants: presentation(
      { title: "Frostclaw Creature Lab", framing: "A cosmic expedition to design a creature that survives the ice." },
      { title: "Frostclaw Creature Studio", framing: "Design and iterate an original survival creature." },
      { title: "Frostclaw Creature Lab", framing: "Engineer a creature and evaluate its survival tradeoffs." },
    ),
    supportVariants: supportVariants({ challenge: ["Design against two habitats", "Justify every survival feature"] }),
    interestSkins: ["neutral", "nature", "space", "games", "art-and-design"],
    hintLadder: [
      { kind: "inspect", text: "Look at your creature. Which feature helps it survive the cold?" },
      { kind: "clue", text: "Think about warmth, food, and safety — which is weakest?" },
      { kind: "explanation", text: "Survival features usually trade off against each other; strengthening one can weaken another." },
      { kind: "example", text: "One option: thick fur for warmth, but it slows movement. This is only one idea — change it if you disagree." },
    ],
    reflectionPrompts: ["What did you change after testing, and why?", "What would you try next time?"],
    evidenceRules: [
      { evidenceType: "idea_created", requiredAction: "Create your own creature idea" },
      { evidenceType: "prediction_made", requiredAction: "Predict how it survives" },
      { evidenceType: "test_completed", requiredAction: "Test it against challenges" },
      { evidenceType: "revision_made", requiredAction: "Revise your design" },
      { evidenceType: "decision_explained", requiredAction: "Explain your final decision" },
      { evidenceType: "mission_completed", requiredAction: "Finish and save the creature" },
    ],
    accessibilityText: "Build a creature using labeled choice controls; every drag has a keyboard alternative.",
    estimatedSessionMinutes: 25,
    status: "available",
    route: "/create/frostclaw",
  },

  "prompt-quest": {
    missionId: "prompt-quest",
    contentVersion: 1,
    conceptIds: ["prompt-construction", "generation-and-iteration", "testing-ai-outputs"],
    learningObjective: "Write a clear prompt, then test and improve it so the result matches your intent.",
    requiredLearnerActions: [
      "Write your first prompt",
      "Inspect the result",
      "Improve the prompt",
      "Compare the two results",
      "Reflect on what you changed",
    ],
    presentationVariants: presentation(
      { title: "Moonlight Market Prompt Quest", framing: "Help a market glow by briefing a poster-making helper." },
      { title: "Moonlight Market Prompt Quest", framing: "Brief a design helper and iterate a poster prompt." },
      { title: "Moonlight Market Prompt Quest", framing: "Engineer a prompt and evaluate result relevance versus truth." },
    ),
    supportVariants: supportVariants({ challenge: ["Limit yourself to one prompt revision", "Predict the result before viewing it"] }),
    interestSkins: ["neutral", "art-and-design", "music", "space", "social-good"],
    hintLadder: [
      { kind: "inspect", text: "Read your prompt back. What might the helper have to guess?" },
      { kind: "clue", text: "Clear prompts name the what, the context, and the important details." },
      { kind: "explanation", text: "A clearer prompt improves relevance, but never guarantees the result is true — you still verify." },
      { kind: "example", text: "One option: add the time and place to your prompt. It's just one idea — keep your own wording if you prefer." },
    ],
    reflectionPrompts: ["What did your improved prompt add?", "What did the helper still get wrong?"],
    evidenceRules: [
      { evidenceType: "first_attempt_created", requiredAction: "Write your first prompt" },
      { evidenceType: "test_completed", requiredAction: "Inspect the result" },
      { evidenceType: "revision_made", requiredAction: "Improve the prompt" },
      { evidenceType: "comparison_completed", requiredAction: "Compare the two results" },
      { evidenceType: "decision_explained", requiredAction: "Reflect on what you changed" },
      { evidenceType: "mission_completed", requiredAction: "Finish and save the poster" },
    ],
    accessibilityText: "Type prompts in labeled text fields; results are described in text, not only images.",
    estimatedSessionMinutes: 20,
    status: "available",
    route: "/adventures/prompt-quest",
  },

  "fairness-detective": {
    missionId: "fairness-detective",
    contentVersion: 1,
    conceptIds: ["bias-and-fairness", "data-and-patterns"],
    learningObjective: "Identify how unbalanced examples can produce unfair results.",
    requiredLearnerActions: [
      "Predict the outcome",
      "Inspect the example data",
      "Identify missing or overrepresented examples",
      "Choose new examples",
      "Test the revised data",
      "Compare the outcomes",
      "Explain one fairness decision",
      "Reflect on a limitation",
    ],
    presentationVariants: presentation(
      { title: "Fairness Detective", framing: "Use creature cards to spot when the examples are unbalanced." },
      { title: "Fairness Detective", framing: "Investigate a recommender whose examples are skewed." },
      { title: "Fairness Detective", framing: "Evaluate a model whose training set over-represents one group." },
    ),
    supportVariants: supportVariants({ challenge: ["Balance the set with the fewest changes", "Name a tradeoff your fix introduces"] }),
    interestSkins: ["neutral", "nature", "games", "sport", "social-good", "space"],
    hintLadder: [
      { kind: "inspect", text: "Count the examples in each group. Are they even?" },
      { kind: "clue", text: "A group with far fewer examples is easy for the system to get wrong." },
      { kind: "explanation", text: "Unbalanced examples bias the result toward the larger group; balancing the examples changes the outcome." },
      { kind: "example", text: "One option: add examples to the smaller group until it's closer to even. Decide the balance yourself." },
    ],
    reflectionPrompts: ["Which fairness decision did you make, and why?", "What does your fix still not solve?"],
    evidenceRules: [
      { evidenceType: "prediction_made", requiredAction: "Predict the outcome" },
      { evidenceType: "risk_identified", requiredAction: "Identify missing or overrepresented examples" },
      { evidenceType: "revision_made", requiredAction: "Choose new examples" },
      { evidenceType: "test_completed", requiredAction: "Test the revised data" },
      { evidenceType: "comparison_completed", requiredAction: "Compare the outcomes" },
      { evidenceType: "decision_explained", requiredAction: "Explain one fairness decision" },
      { evidenceType: "mission_completed", requiredAction: "Finish and save the investigation" },
    ],
    accessibilityText: "Group examples with labeled add/remove buttons; drag actions have keyboard equivalents.",
    estimatedSessionMinutes: 25,
    status: "available",
    route: "/missions/fairness-detective",
  },

  "verification-lab": {
    missionId: "verification-lab",
    contentVersion: 1,
    conceptIds: ["hallucinations-and-verification", "testing-ai-outputs"],
    learningObjective: "Check an AI-style claim against provided evidence.",
    requiredLearnerActions: [
      "Predict whether the claim is reliable",
      "Identify the claim's parts",
      "Inspect the evidence cards",
      "Mark supporting evidence",
      "Mark conflicting evidence",
      "Revise the claim",
      "Explain your confidence level",
      "Reflect on what is still uncertain",
    ],
    presentationVariants: presentation(
      { title: "Verification Lab", framing: "Decide if a short claim is supported, uncertain, or unsupported." },
      { title: "Verification Lab", framing: "Weigh several sources to judge a claim's reliability." },
      { title: "Verification Lab", framing: "Reconcile conflicting sources and state a calibrated confidence." },
    ),
    supportVariants: supportVariants({ challenge: ["Handle a source that conflicts with two others", "State your confidence as a range"] }),
    interestSkins: ["neutral", "space", "nature", "social-good", "coding", "sport"],
    hintLadder: [
      { kind: "inspect", text: "Read the claim again. What exactly does it say must be true?" },
      { kind: "clue", text: "Check each evidence card: does it support the claim, go against it, or neither?" },
      { kind: "explanation", text: "A claim is only as strong as its evidence; conflicting sources lower your confidence." },
      { kind: "example", text: "One option: mark the two matching cards as support and the odd one as conflict — then decide for yourself." },
    ],
    reflectionPrompts: ["Why did you choose that confidence level?", "What evidence would change your mind?"],
    evidenceRules: [
      { evidenceType: "prediction_made", requiredAction: "Predict whether the claim is reliable" },
      { evidenceType: "source_checked", requiredAction: "Inspect the evidence cards" },
      { evidenceType: "comparison_completed", requiredAction: "Mark supporting and conflicting evidence" },
      { evidenceType: "revision_made", requiredAction: "Revise the claim" },
      { evidenceType: "decision_explained", requiredAction: "Explain your confidence level" },
      { evidenceType: "mission_completed", requiredAction: "Finish and save the verification" },
    ],
    accessibilityText: "Evidence cards are text-labeled; support/conflict marks use labeled toggle buttons.",
    estimatedSessionMinutes: 25,
    status: "available",
    route: "/missions/verification-lab",
  },
};

export const ALL_MISSIONS: MissionRegistryEntry[] = Object.values(MISSION_REGISTRY);

export function getMissionEntry(id: string): MissionRegistryEntry | undefined {
  return MISSION_REGISTRY[id];
}

/** Routes that actually exist in the app (used by validation). */
export const IMPLEMENTED_ROUTES = new Set<string>([
  "/create/frostclaw",
  "/adventures/prompt-quest",
  "/missions/fairness-detective",
  "/missions/verification-lab",
]);

export { ALL_SKINS };
