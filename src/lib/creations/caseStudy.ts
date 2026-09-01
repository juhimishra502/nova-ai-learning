/**
 * Normalize a Frostclaw OR Prompt Quest artifact into one case-study shape so
 * the creation detail + print views can render the same ten sections for both.
 * Pure; presentation lives in the components.
 */
import type { CreationArtifact, LearnerEvidence } from "@/lib/data/types";
import { computeThinkingPowers } from "@/lib/data/thinkingPowers";
import { getMission } from "@/lib/content/missions";
import { buildThinkingTrailParts as fcTrail } from "@/lib/mission/frostclaw/artifact";
import { FIT_LABELS as FC_FIT, SCENARIO_LABELS as FC_SCEN } from "@/lib/mission/frostclaw/constants";
import { buildThinkingTrailParts as pqTrail } from "@/lib/mission/prompt-quest/artifact";
import { LABELS as PQ_LABELS } from "@/lib/mission/prompt-quest/constants";

export type CaseStudyKind = "creature" | "poster" | "creation";

export interface CaseStudyTrail {
  myFirstIdea: string;
  myDecisions: string[];
  novasContribution: string;
  whatITested: string[];
  whatIChanged: string[];
  whyIChanged: string;
  myFinalExplanation: string;
}

export interface CaseStudy {
  kind: CaseStudyKind;
  title: string;
  missionName: string;
  createdAt: string;
  firstIdea: string;
  decisions: string[];
  contribution: string;
  questioned: string;
  tested: string[];
  changed: string[];
  finalExplanation: string;
  trail: CaseStudyTrail;
  thinkingPowers: string[];
}

export function buildCaseStudy(
  artifact: CreationArtifact,
  evidence: LearnerEvidence[],
  learnerId: string,
): CaseStudy {
  const missionName =
    getMission(artifact.missionId)?.variants.studio.displayTitle ?? artifact.missionId;
  const thinkingPowers = computeThinkingPowers(
    evidence.filter((e) => e.learnerId === learnerId && e.missionId === artifact.missionId),
    learnerId,
  )
    .filter((p) => p.observationCount > 0)
    .map((p) => p.label);

  if (artifact.frostclaw) {
    const d = artifact.frostclaw;
    const trail = fcTrail(d);
    return {
      kind: "creature",
      title: artifact.title,
      missionName,
      createdAt: artifact.createdAt,
      firstIdea: `${d.firstIdea.creature.name}: ${d.firstIdea.survivalExplanation}`,
      decisions: trail.myDecisions,
      contribution: d.novaAlternative.summary,
      questioned: [d.judgment.mightFail, d.judgment.misunderstood].filter(Boolean).join(" · "),
      tested: d.testResults.map((r) => `${FC_SCEN[r.scenario]}: ${FC_FIT[r.fit]}`),
      changed: trail.whatIChanged,
      finalExplanation: d.finalExplanation,
      trail,
      thinkingPowers,
    };
  }

  if (artifact.promptQuest) {
    const d = artifact.promptQuest;
    const trail = pqTrail(d);
    const assumptions = d.secondResult.assumptions.length
      ? `AI Artist assumptions to verify: ${d.secondResult.assumptions.join(", ")}.`
      : "The AI Artist made no unsupported assumptions.";
    return {
      kind: "poster",
      title: artifact.title,
      missionName,
      createdAt: artifact.createdAt,
      firstIdea: `${d.intent.eventName}: ${d.intent.originalIdea}`,
      decisions: trail.myDecisions,
      contribution: `Nova taught the What + Context + Style + Important details framework (it did not write the prompt). ${assumptions}`,
      questioned: [d.inspection.missingOrInvented, d.inspection.invented].filter(Boolean).join(" · "),
      tested: [
        `Experiment: changed ${PQ_LABELS.variable[d.experiment.variable]} — predicted “${d.experiment.prediction}”`,
        `Chose the ${d.comparison.wouldUse} poster`,
      ],
      changed: trail.whatIChanged,
      finalExplanation: d.finalExplanation,
      trail,
      thinkingPowers,
    };
  }

  if (artifact.classifier) {
    const d = artifact.classifier;
    const challenge = d.challengeId
      .split("-")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
    const changed = d.improvement || "Added a tested example to the training data.";
    return {
      kind: "creation",
      title: artifact.title,
      missionName: "AI Classifier Studio",
      createdAt: artifact.createdAt,
      firstIdea: `${challenge}: ${d.decisionQuestion}`,
      decisions: [
        `Labels: ${d.labels.map((label) => label.name).join(" and ")}`,
        `${d.trainingExamples.length} labelled training examples`,
      ],
      contribution: "Nova ran a transparent word-pattern simulation locally. It did not invent the learner's examples or make a real-world decision.",
      questioned: d.tests.some((test) => !test.correct)
        ? "The learner found at least one prediction that needed correction."
        : "The learner checked confidence and matched words instead of accepting the prediction blindly.",
      tested: d.tests.map((test) => {
        const predicted = d.labels.find((label) => label.id === test.predictedLabelId)?.name ?? test.predictedLabelId;
        return `“${test.input}” → ${predicted} (${test.confidence}% pattern match)`;
      }),
      changed: [changed],
      finalExplanation: d.reflection,
      trail: {
        myFirstIdea: `${challenge}: ${d.decisionQuestion}`,
        myDecisions: d.trainingExamples.map((item) => item.text),
        novasContribution: "A local, explainable word-pattern simulation and prediction comparison.",
        whatITested: d.tests.map((test) => test.input),
        whatIChanged: [changed],
        whyIChanged: d.reflection,
        myFinalExplanation: d.reflection,
      },
      thinkingPowers,
    };
  }

  // Fallback for a non-mission artifact (shouldn't occur in the MVP).
  return {
    kind: "creation",
    title: artifact.title,
    missionName,
    createdAt: artifact.createdAt,
    firstIdea: artifact.learnerContribution,
    decisions: [],
    contribution: artifact.aiContribution,
    questioned: "",
    tested: [],
    changed: [artifact.learnerChanges],
    finalExplanation: "",
    trail: {
      myFirstIdea: artifact.learnerContribution,
      myDecisions: [],
      novasContribution: artifact.aiContribution,
      whatITested: [],
      whatIChanged: [artifact.learnerChanges],
      whyIChanged: "",
      myFinalExplanation: "",
    },
    thinkingPowers,
  };
}
