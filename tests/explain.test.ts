import { describe, expect, it } from "vitest";
import {
  EXPLAIN_CONCEPTS,
  EXPLAIN_CONCEPTS_BY_ID,
  conceptsBySubject,
} from "@/lib/explain/concepts";
import {
  buildFallbackLesson,
  looksLikeExplainRequest,
  searchConcepts,
} from "@/lib/explain/search";
import { EXPLAIN_SUBJECTS, type ExplainConcept } from "@/lib/explain/types";

const KINDS_NEEDING_DATA: Record<string, keyof NonNullable<ExplainConcept["visualData"]>> = {
  barChart: "barChart",
  cycle: "cycle",
  timeline: "timeline",
  map: "map",
  layeredDiagram: "layered",
};

function assertWellFormed(c: ExplainConcept) {
  expect(c.id.length).toBeGreaterThan(0);
  expect(c.title.length).toBeGreaterThan(0);
  expect(EXPLAIN_SUBJECTS).toContain(c.subject);
  // Exactly three explanation steps.
  expect(c.steps).toHaveLength(3);
  c.steps.forEach((s) => expect(s.length).toBeGreaterThan(0));
  // Quizzes: answer index inside options, at least two options.
  for (const quiz of [c.prediction, c.check]) {
    expect(quiz.options.length).toBeGreaterThanOrEqual(2);
    expect(quiz.answer).toBeGreaterThanOrEqual(0);
    expect(quiz.answer).toBeLessThan(quiz.options.length);
    expect(quiz.explanation.length).toBeGreaterThan(0);
  }
  // Control range is sane and the initial value is inside it.
  expect(c.control.max).toBeGreaterThanOrEqual(c.control.min);
  expect(c.control.initial).toBeGreaterThanOrEqual(c.control.min);
  expect(c.control.initial).toBeLessThanOrEqual(c.control.max);
  // Parameterised visuals carry the matching data payload.
  const needs = KINDS_NEEDING_DATA[c.visualKind];
  if (needs) {
    expect(c.visualData, `${c.id} needs ${needs} data`).toBeDefined();
    expect(c.visualData?.[needs], `${c.id} missing ${needs} data`).toBeDefined();
  }
}

describe("Explain library", () => {
  it("1. covers school subjects and a beginner AI-literacy path", () => {
    expect(EXPLAIN_CONCEPTS.length).toBe(60);
    const counts: Record<string, number> = {
      Maths: 12,
      Science: 14,
      History: 13,
      Geography: 13,
      "AI & Technology": 8,
    };
    for (const subject of EXPLAIN_SUBJECTS) {
      expect(conceptsBySubject(subject).length).toBe(counts[subject]);
    }
  });

  it("1b. tags every concept with a class 5–12 range and CBSE/ICSE boards", () => {
    for (const c of EXPLAIN_CONCEPTS) {
      expect(c.classMin, c.id).toBeGreaterThanOrEqual(5);
      expect(c.classMax, c.id).toBeLessThanOrEqual(12);
      expect(c.classMin, c.id).toBeLessThanOrEqual(c.classMax);
      expect(c.boards.length, c.id).toBeGreaterThan(0);
      c.boards.forEach((b) => expect(["CBSE", "ICSE"]).toContain(b));
    }
  });

  it("2. has unique ids and a working id index", () => {
    const ids = EXPLAIN_CONCEPTS.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(EXPLAIN_CONCEPTS_BY_ID.fractions?.title).toBe("Fractions");
  });

  it("3. every concept is well-formed (steps, quizzes, control, visual data)", () => {
    EXPLAIN_CONCEPTS.forEach(assertWellFormed);
  });

  it("4. every catalog concept has search keywords", () => {
    EXPLAIN_CONCEPTS.forEach((c) => expect(c.keywords.length).toBeGreaterThan(0));
  });
});

describe("Explain background search (offline, deterministic)", () => {
  const cases: Array<[string, string]> = [
    ["explain volcanoes", "volcanoes"],
    ["photosynthesis", "photosynthesis"],
    ["teach me pythagoras", "pythagorean-theorem"],
    ["the water cycle", "water-cycle"],
    ["world war 2 timeline", "world-wars"],
    ["continents and oceans", "continents-oceans"],
    ["how do fractions work", "fractions"],
    ["what is gravity", "gravity"],
    ["AI concepts", "ai-concepts-start-here"],
  ];

  it.each(cases)("5. maps %j to the %s concept", (query, expectedId) => {
    expect(searchConcepts(query).best?.id).toBe(expectedId);
  });

  it("6. is deterministic for the same query", () => {
    const a = searchConcepts("explain the roman empire");
    const b = searchConcepts("explain the roman empire");
    expect(a.best?.id).toBe(b.best?.id);
    expect(a.matches.map((m) => m.id)).toEqual(b.matches.map((m) => m.id));
  });

  it("7. returns no match for gibberish", () => {
    expect(searchConcepts("qwerty zxcvb nonsense").best).toBeNull();
    expect(searchConcepts("   ").best).toBeNull();
  });

  it("7b. never matches the word AI inside an unrelated word", () => {
    expect(searchConcepts("AI concepts").best?.id).toBe("ai-concepts-start-here");
    expect(searchConcepts("AI concepts").best?.id).not.toBe("food-chain");
    expect(searchConcepts("food chains").best?.id).toBe("food-chain");
  });

  it("8. detects teaching-style requests", () => {
    expect(looksLikeExplainRequest("explain volcanoes")).toBe(true);
    expect(looksLikeExplainRequest("what is gravity")).toBe(true);
    expect(looksLikeExplainRequest("")).toBe(false);
  });
});

describe("Explain universal fallback", () => {
  it("9. builds a well-formed visual lesson for any un-catalogued concept", () => {
    const lesson = buildFallbackLesson("black holes");
    expect(lesson.visualKind).toBe("genericDiagram");
    assertWellFormed(lesson);
    expect(lesson.title.toLowerCase()).toContain("black holes");
  });

  it("10. is deterministic", () => {
    expect(buildFallbackLesson("quantum entanglement")).toEqual(
      buildFallbackLesson("quantum entanglement"),
    );
  });

  it("11. guesses a plausible subject from the query", () => {
    expect(buildFallbackLesson("the french revolution").subject).toBe("History");
    expect(buildFallbackLesson("multiplying numbers").subject).toBe("Maths");
  });
});
