import { describe, expect, it } from "vitest";
import {
  CLASSIFIER_CHALLENGES,
  canTrainClassifier,
  classifyText,
  tokenizeExample,
  topFeatures,
  type TrainingExample,
} from "@/lib/ai-classifier/model";

describe("AI Classifier Studio model", () => {
  it("ships balanced beginner challenges that are ready to train", () => {
    expect(CLASSIFIER_CHALLENGES).toHaveLength(3);

    for (const challenge of CLASSIFIER_CHALLENGES) {
      expect(challenge.labels).toHaveLength(2);
      expect(canTrainClassifier(challenge.seedExamples, challenge.labels)).toBe(true);
      for (const label of challenge.labels) {
        expect(
          challenge.seedExamples.filter((example) => example.labelId === label.id),
        ).toHaveLength(3);
      }
    }
  });

  it("classifies every curated test case deterministically", () => {
    for (const challenge of CLASSIFIER_CHALLENGES) {
      for (const testCase of challenge.testCases) {
        const first = classifyText(
          challenge.seedExamples,
          challenge.labels,
          testCase.input,
        );
        const second = classifyText(
          challenge.seedExamples,
          challenge.labels,
          testCase.input,
        );

        expect(first.predictedLabelId).toBe(testCase.expectedLabelId);
        expect(second).toEqual(first);
      }
    }
  });

  it("makes an unfamiliar guess visible instead of pretending to understand", () => {
    const challenge = CLASSIFIER_CHALLENGES[0];
    const result = classifyText(
      challenge.seedExamples,
      challenge.labels,
      "mysterious silver object",
    );

    expect(result.explanation).toMatch(/low-information guess/i);
    expect(result.confidence).toBe(50);
  });

  it("learns from a learner correction", () => {
    const challenge = CLASSIFIER_CHALLENGES[0];
    const input = "mysterious banana wrapper";
    const before = classifyText(challenge.seedExamples, challenge.labels, input);
    const correction: TrainingExample = {
      id: "learner-correction",
      text: input,
      labelId: "compost",
    };
    const after = classifyText(
      [...challenge.seedExamples, correction],
      challenge.labels,
      input,
    );

    expect(before.predictedLabelId).toBe("compost");
    expect(after.predictedLabelId).toBe("compost");
    expect(after.confidence).toBeGreaterThan(before.confidence);
  });

  it("tokenizes and ranks inspectable word features", () => {
    const challenge = CLASSIFIER_CHALLENGES[1];
    expect(tokenizeExample("Click the FREE prize link!")).toEqual([
      "click",
      "free",
      "prize",
      "link",
    ]);
    expect(topFeatures(challenge.seedExamples, "suspicious", 3)).toEqual([
      "click",
      "free",
      "gift",
    ]);
  });
});
