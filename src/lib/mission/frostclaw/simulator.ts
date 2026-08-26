/**
 * Deterministic survival simulator for Planet Glacia. Pure: same creature ->
 * same results. No numeric score, no pass/fail, no "perfect creature" — each
 * scenario returns a qualitative fit plus helpful features, possible
 * vulnerabilities, and questions to consider. Multiple designs can succeed
 * differently.
 */
import {
  FIT_LABELS,
  LABELS,
  SCENARIO_LABELS,
  SCENARIOS,
  type Fit,
  type ScenarioId,
  type SurvivalFeature,
} from "./constants";
import type { Creature, ScenarioResult } from "./types";

interface Rule {
  helpfulFeatures: SurvivalFeature[];
  riskyFeatures: SurvivalFeature[];
  helpfulEnergy: Creature["energySource"][];
  riskyEnergy: Creature["energySource"][];
  helpfulBody: Creature["bodyForm"][];
  riskyBody: Creature["bodyForm"][];
  question: string;
}

const RULES: Record<ScenarioId, Rule> = {
  "whiteout-wind": {
    helpfulFeatures: ["thick-fur", "grip-pads", "burrowing-claws"],
    riskyFeatures: ["wind-sail-fins", "reflective-scales"],
    helpfulEnergy: [],
    riskyEnergy: [],
    helpfulBody: ["serpentine", "insectoid", "quadruped"],
    riskyBody: ["avian"],
    question: "How does it stay anchored when the winds pick up?",
  },
  "deep-freeze-night": {
    helpfulFeatures: ["thick-fur", "blubber", "antifreeze-blood", "heat-core"],
    riskyFeatures: ["reflective-scales"],
    helpfulEnergy: ["geothermal", "stores-fat"],
    riskyEnergy: ["absorbs-light"],
    helpfulBody: [],
    riskyBody: [],
    question: "Where does its warmth come from after dark?",
  },
  "food-shortage": {
    helpfulFeatures: ["camouflage", "scent-tracking" as SurvivalFeature],
    riskyFeatures: ["heat-core"],
    helpfulEnergy: ["stores-fat", "eats-lichen"],
    riskyEnergy: ["hunts-prey"],
    helpfulBody: [],
    riskyBody: [],
    question: "How does it get energy when prey and plants are rare?",
  },
  "frozen-terrain": {
    helpfulFeatures: ["grip-pads", "burrowing-claws"],
    riskyFeatures: [],
    helpfulEnergy: [],
    riskyEnergy: [],
    helpfulBody: ["serpentine", "insectoid", "quadruped"],
    riskyBody: ["biped", "blob"],
    question: "How does it move across slick, hard ice?",
  },
};

function featureLabels(features: SurvivalFeature[]): string[] {
  return features.map((f) => LABELS.feature[f] ?? f);
}

function evaluateScenario(creature: Creature, id: ScenarioId): ScenarioResult {
  const rule = RULES[id];
  const owned = new Set<SurvivalFeature>([
    creature.mainFeature,
    creature.secondaryFeature,
  ]);
  // scent-tracking lives in the special-sense slot; count it as helpful too.
  const senseHelpsFood =
    id === "food-shortage" && creature.specialSense === "scent-tracking";

  const helpful: string[] = [];
  const risky: string[] = [];

  for (const f of rule.helpfulFeatures) if (owned.has(f)) helpful.push(LABELS.feature[f] ?? f);
  if (senseHelpsFood) helpful.push(LABELS.sense["scent-tracking"]);
  for (const f of rule.riskyFeatures) if (owned.has(f)) risky.push(LABELS.feature[f] ?? f);

  if (rule.helpfulEnergy.includes(creature.energySource))
    helpful.push(LABELS.energySource[creature.energySource]);
  if (rule.riskyEnergy.includes(creature.energySource))
    risky.push(LABELS.energySource[creature.energySource]);

  if (rule.helpfulBody.includes(creature.bodyForm))
    helpful.push(LABELS.bodyForm[creature.bodyForm]);
  if (rule.riskyBody.includes(creature.bodyForm))
    risky.push(LABELS.bodyForm[creature.bodyForm]);

  let fit: Fit;
  if (helpful.length > 0 && risky.length === 0) fit = "strong-fit";
  else if (helpful.length > 0 && risky.length > 0) fit = "interesting-trade-off";
  else fit = "needs-attention";

  return {
    scenario: id,
    label: SCENARIO_LABELS[id],
    fit,
    helpfulFeatures: helpful,
    vulnerabilities: risky,
    questions: [rule.question],
  };
}

/** Run all four scenarios for a creature. Deterministic. */
export function runSimulation(creature: Creature): ScenarioResult[] {
  return SCENARIOS.map((id) => evaluateScenario(creature, id));
}

export { FIT_LABELS, featureLabels };
