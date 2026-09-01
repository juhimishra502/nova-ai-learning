/**
 * Local, offline "background search" over the concept library, plus a universal
 * fallback so ANY typed concept returns a structured visual lesson. Everything
 * here is pure and deterministic (no network, no randomness, no clock) so the
 * app stays offline-safe and reproducible.
 */
import { EXPLAIN_CONCEPTS } from "./concepts";
import { DEFAULT_GRADE } from "./grades";
import type { ExplainConcept, ExplainSubject } from "./types";

const STOPWORDS = new Set([
  "explain", "teach", "tell", "show", "me", "the", "a", "an", "what", "whats",
  "is", "are", "how", "do", "does", "of", "to", "about", "i", "want", "wanna",
  "learn", "understand", "please", "can", "you", "with", "visuals", "visually",
  "visual", "in", "detail", "details", "on", "my", "for", "and", "why",
  "concept", "concepts", "topic", "topics", "lesson", "study", "help",
]);

function normalize(input: string): string {
  return input.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function tokenize(input: string): string[] {
  return normalize(input)
    .split(" ")
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));
}

/** Match a complete word or phrase, never a fragment inside another word.
 *  For example, `ai` matches "AI concepts" but not "food chain". */
function containsTerm(text: string, term: string): boolean {
  const normalizedText = normalize(text);
  const normalizedTerm = normalize(term);
  if (!normalizedText || !normalizedTerm) return false;
  return ` ${normalizedText} `.includes(` ${normalizedTerm} `);
}

/** Score how well a concept answers the query. Higher is better; 0 = no match. */
function scoreConcept(concept: ExplainConcept, rawQuery: string, tokens: string[]): number {
  let score = 0;
  const title = normalize(concept.title);
  const hayTokens = new Set(normalize(`${title} ${concept.keywords.join(" ")}`).split(" "));

  if (rawQuery.length > 0 && containsTerm(title, rawQuery)) score += 6;

  for (const kw of concept.keywords) {
    const k = normalize(kw);
    if (rawQuery.length > 0 && containsTerm(rawQuery, k)) score += 5 + Math.min(2, k.length * 0.05);
  }

  for (const token of tokens) {
    if (hayTokens.has(token)) score += 1;
  }
  return score;
}

export interface SearchResult {
  /** Best matching concept, or null when nothing in the library matches. */
  best: ExplainConcept | null;
  /** All matching concepts, most relevant first. */
  matches: ExplainConcept[];
}

/** Search the local library for concepts matching a free-text request. */
export function searchConcepts(query: string): SearchResult {
  const rawQuery = normalize(query);
  const tokens = tokenize(query);
  if (rawQuery.length === 0) return { best: null, matches: [] };

  const scored = EXPLAIN_CONCEPTS.map((concept) => ({
    concept,
    score: scoreConcept(concept, rawQuery, tokens),
  }))
    .filter((entry) => entry.score > 0)
    // Stable, deterministic ordering: score desc, then registry order.
    .sort((a, b) => b.score - a.score);

  return {
    best: scored.length > 0 ? scored[0].concept : null,
    matches: scored.map((entry) => entry.concept),
  };
}

/** True when the text reads like a request to be taught something. */
export function looksLikeExplainRequest(input: string): boolean {
  return /\b(learn|understand|explain|teach|study|visuali[sz]e|show|what\s+is|how\s+(do|does)|tell\s+me)\b/i.test(
    input,
  );
}

// --- Universal fallback ----------------------------------------------------

const SUBJECT_HINTS: Array<{ subject: ExplainSubject; test: RegExp }> = [
  { subject: "AI & Technology", test: /\b(ai|artificial intelligence|machine learning|model training|training data|prompt|chatbot|algorithm)\b/i },
  { subject: "Maths", test: /\b(math|maths|number|equation|algebra|geometry|fraction|angle|percent|ratio|graph|calculat)/i },
  { subject: "History", test: /\b(histor|ancient|war|empire|king|queen|century|revolution|civiliz|medieval|dynasty)/i },
  { subject: "Geography", test: /\b(geograph|river|mountain|climate|country|continent|ocean|earth|map|volcano|weather|biome)/i },
  { subject: "Science", test: /\b(scien|energy|force|atom|cell|plant|animal|body|space|planet|light|sound|chemi|physic|biolog)/i },
];

function guessSubject(query: string): ExplainSubject {
  for (const hint of SUBJECT_HINTS) {
    if (hint.test.test(query)) return hint.subject;
  }
  return "Science";
}

function titleCase(input: string): string {
  const trimmed = input.trim().replace(/\s+/g, " ").slice(0, 48);
  if (trimmed.length === 0) return "Your concept";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/** Subject-tailored scaffolding for the fallback lesson. Still a "how to learn
 *  this" method (no invented facts), but framed the way each subject is best
 *  approached. */
const SUBJECT_SCAFFOLD: Record<
  ExplainSubject,
  { why: string; short: [string, string, string]; steps: (t: string) => [string, string, string] }
> = {
  Maths: {
    why: "Maths ideas click when you connect the words to numbers and a worked example.",
    short: ["Name it", "Find the rule", "Try an example"],
    steps: (t) => [
      `Name it: what is "${t}" in one sentence?`,
      "Find the rule, pattern or formula it uses.",
      "Try it on a small example with real numbers.",
    ],
  },
  Science: {
    why: "Science makes sense when you link an idea to its cause and something you can see.",
    short: ["Name it", "Find the cause", "Observe it"],
    steps: (t) => [
      `Name it: what is "${t}" in one sentence?`,
      "Find the cause or process behind it.",
      "Connect it to something you can observe in real life.",
    ],
  },
  History: {
    why: "History sticks when you fix an event in time and ask why it mattered.",
    short: ["Name it", "When & who", "Why it mattered"],
    steps: (t) => [
      `Name it: what is "${t}" in one sentence?`,
      "Place it in time — when did it happen and who was involved?",
      "Ask why it mattered and what changed because of it.",
    ],
  },
  Geography: {
    why: "Geography makes sense when you tie an idea to a place and its effects.",
    short: ["Name it", "Where & why", "Who it affects"],
    steps: (t) => [
      `Name it: what is "${t}" in one sentence?`,
      "Ask where it is and what shapes it.",
      "Connect it to how it affects people and places.",
    ],
  },
  "AI & Technology": {
    why: "AI ideas make sense when you trace the input, the pattern or rule, and the output a person must check.",
    short: ["Name the task", "Trace the input", "Test the output"],
    steps: (t) => [
      `Name the task: what should "${t}" help a person do?`,
      "Trace what information, examples or rules the system uses.",
      "Test the output, look for mistakes or unfair gaps, and improve it.",
    ],
  },
};

/**
 * Build a deterministic, structured visual lesson for a concept that isn't in
 * the curated library. It teaches a general "understand any concept" strategy
 * and renders the generic diagram — so the tutor never dead-ends on "not found".
 */
export function buildFallbackLesson(query: string): ExplainConcept {
  const title = titleCase(query);
  const subject = guessSubject(query);
  const scaffold = SUBJECT_SCAFFOLD[subject];
  return {
    id: "fallback",
    subject,
    title,
    icon: "🧠",
    visualKind: "genericDiagram",
    keywords: [],
    summary: `A guided ${subject.toLowerCase()} way to break down and understand "${title}".`,
    whyItMatters: scaffold.why,
    hook: `That's not in Nova's library yet — so let's break "${title}" down the ${subject} way: ${scaffold.short
      .join(", ")
      .toLowerCase()}.`,
    prediction: {
      question: "What's the strongest first step to understand a brand-new idea?",
      options: [
        "Say what it means in your own words",
        "Memorise it silently",
        "Jump straight to the hardest part",
      ],
      answer: 0,
      explanation:
        "Putting an idea in your own words shows what you already grasp and what to explore next.",
    },
    steps: scaffold.steps(title),
    control: { label: "Reveal detail", min: 1, max: 3, step: 1, initial: 1, format: "step {v}" },
    check: {
      question: "Which action helps you remember a concept best?",
      options: [
        "Explain it to someone else",
        "Read it once, quickly",
        "Skip every example",
      ],
      answer: 0,
      explanation:
        "Explaining an idea out loud (the 'teach it' method) is one of the most effective ways to learn.",
    },
    visualData: { generic: { query: title, steps: scaffold.short } },
    ...DEFAULT_GRADE,
  };
}
