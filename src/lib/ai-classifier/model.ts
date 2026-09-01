export type ClassifierChallengeId = "recycling-sorter" | "message-shield" | "space-scanner";

export interface ClassifierLabel {
  id: string;
  name: string;
  icon: string;
  color: string;
}

export interface TrainingExample {
  id: string;
  text: string;
  labelId: string;
}

export interface ClassifierTestCase {
  input: string;
  expectedLabelId: string;
}

export interface ClassifierChallenge {
  id: ClassifierChallengeId;
  title: string;
  icon: string;
  description: string;
  decisionQuestion: string;
  realWorldNote: string;
  labels: [ClassifierLabel, ClassifierLabel];
  seedExamples: TrainingExample[];
  testCases: ClassifierTestCase[];
}

export interface LabelScore {
  labelId: string;
  score: number;
  percent: number;
  matchedTokens: string[];
}

export interface PredictionResult {
  input: string;
  predictedLabelId: string;
  confidence: number;
  scores: LabelScore[];
  explanation: string;
}

export interface ClassifierTestResult extends PredictionResult {
  expectedLabelId: string;
  correct: boolean;
}

export interface ClassifierArtifactData {
  challengeId: ClassifierChallengeId;
  decisionQuestion: string;
  labels: [ClassifierLabel, ClassifierLabel];
  trainingExamples: TrainingExample[];
  tests: ClassifierTestResult[];
  improvement: string;
  reflection: string;
  modelKind: "local-word-pattern-classifier";
}

const STOPWORDS = new Set([
  "a", "an", "and", "are", "as", "at", "be", "for", "from", "has", "in", "is",
  "it", "of", "on", "or", "the", "this", "to", "with", "you", "your",
]);

export function tokenizeExample(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 2 && !STOPWORDS.has(word));
}

function example(id: string, text: string, labelId: string): TrainingExample {
  return { id, text, labelId };
}

export const CLASSIFIER_CHALLENGES: ClassifierChallenge[] = [
  {
    id: "recycling-sorter",
    title: "Recycling sorter",
    icon: "♻️",
    description: "Teach a model to sort everyday waste using labelled examples.",
    decisionQuestion: "Should this item be recycled or composted?",
    realWorldNote: "Real recycling rules differ by location. This activity teaches classification, not local disposal advice.",
    labels: [
      { id: "recycle", name: "Recycle", icon: "🔵", color: "#38bdf8" },
      { id: "compost", name: "Compost", icon: "🌱", color: "#34d399" },
    ],
    seedExamples: [
      example("recycle-1", "clean glass bottle", "recycle"),
      example("recycle-2", "empty plastic bottle", "recycle"),
      example("recycle-3", "paper newspaper", "recycle"),
      example("compost-1", "banana peel food", "compost"),
      example("compost-2", "apple core food", "compost"),
      example("compost-3", "vegetable scraps food", "compost"),
    ],
    testCases: [
      { input: "empty glass jar", expectedLabelId: "recycle" },
      { input: "old banana peel", expectedLabelId: "compost" },
      { input: "clean paper box", expectedLabelId: "recycle" },
    ],
  },
  {
    id: "message-shield",
    title: "Message shield",
    icon: "🛡️",
    description: "Teach a model to spot word patterns in ordinary and suspicious messages.",
    decisionQuestion: "Does this message look ordinary or suspicious?",
    realWorldNote: "A real safety filter needs far more data and human review. Never use this small simulation for real security decisions.",
    labels: [
      { id: "ordinary", name: "Ordinary", icon: "💬", color: "#a78bfa" },
      { id: "suspicious", name: "Suspicious", icon: "⚠️", color: "#fb7185" },
    ],
    seedExamples: [
      example("ordinary-1", "science club meeting today", "ordinary"),
      example("ordinary-2", "mum says dinner is ready", "ordinary"),
      example("ordinary-3", "homework file attached", "ordinary"),
      example("suspicious-1", "urgent click this prize link", "suspicious"),
      example("suspicious-2", "you won a free gift", "suspicious"),
      example("suspicious-3", "send your password now", "suspicious"),
    ],
    testCases: [
      { input: "free prize waiting click link", expectedLabelId: "suspicious" },
      { input: "club meeting starts today", expectedLabelId: "ordinary" },
      { input: "urgent password check", expectedLabelId: "suspicious" },
    ],
  },
  {
    id: "space-scanner",
    title: "Space object scanner",
    icon: "🪐",
    description: "Teach a model to separate descriptions of planets and stars.",
    decisionQuestion: "Is this description about a planet or a star?",
    realWorldNote: "This model reads words in descriptions; it does not analyse telescope images.",
    labels: [
      { id: "planet", name: "Planet", icon: "🪐", color: "#22d3ee" },
      { id: "star", name: "Star", icon: "⭐", color: "#fbbf24" },
    ],
    seedExamples: [
      example("planet-1", "rocky world orbits a star", "planet"),
      example("planet-2", "gas giant has many moons", "planet"),
      example("planet-3", "small planet follows an orbit", "planet"),
      example("star-1", "hot glowing ball of gas", "star"),
      example("star-2", "a star makes its own light", "star"),
      example("star-3", "bright sun gives heat and energy", "star"),
    ],
    testCases: [
      { input: "glowing star makes bright light", expectedLabelId: "star" },
      { input: "rocky world with two moons", expectedLabelId: "planet" },
      { input: "hot gas gives energy", expectedLabelId: "star" },
    ],
  },
];

export function getClassifierChallenge(id: string): ClassifierChallenge | null {
  return CLASSIFIER_CHALLENGES.find((challenge) => challenge.id === id) ?? null;
}

export function canTrainClassifier(
  examples: TrainingExample[],
  labels: [ClassifierLabel, ClassifierLabel],
): boolean {
  return labels.every((label) => examples.filter((item) => item.labelId === label.id).length >= 3);
}

export function topFeatures(
  examples: TrainingExample[],
  labelId: string,
  limit = 5,
): string[] {
  const counts = new Map<string, number>();
  for (const item of examples.filter((entry) => entry.labelId === labelId)) {
    for (const token of tokenizeExample(item.text)) {
      counts.set(token, (counts.get(token) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([token]) => token);
}

export function classifyText(
  examples: TrainingExample[],
  labels: [ClassifierLabel, ClassifierLabel],
  input: string,
): PredictionResult {
  const inputTokens = [...new Set(tokenizeExample(input))];
  const raw = labels.map((label) => {
    const counts = new Map<string, number>();
    for (const item of examples.filter((entry) => entry.labelId === label.id)) {
      for (const token of tokenizeExample(item.text)) {
        counts.set(token, (counts.get(token) ?? 0) + 1);
      }
    }
    const matchedTokens = inputTokens.filter((token) => counts.has(token));
    const score = 1 + matchedTokens.reduce((sum, token) => sum + (counts.get(token) ?? 0) * 2, 0);
    return { labelId: label.id, score, matchedTokens };
  });

  const total = raw.reduce((sum, item) => sum + item.score, 0);
  const scores: LabelScore[] = raw.map((item) => ({
    ...item,
    percent: Math.round((item.score / total) * 100),
  }));
  const winner = [...scores].sort((a, b) => b.score - a.score)[0];
  const confidence = winner.percent;
  const matched = winner.matchedTokens;

  return {
    input,
    predictedLabelId: winner.labelId,
    confidence,
    scores,
    explanation: matched.length
      ? `The strongest matching words were: ${matched.join(", ")}.`
      : "The model found no familiar words, so this is a low-information guess.",
  };
}
