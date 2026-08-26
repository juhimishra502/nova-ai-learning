/**
 * Deterministic, LOCAL "Nova's alternative" generator. No external model.
 *
 * It takes the learner's COMMITTED idea and produces a meaningfully different
 * strategy (rotated body form, energy source, and features), then derives at
 * least one strength and one vulnerability from the survival simulator. It
 * never claims superiority and is always labelled "Nova's alternative".
 * Same committed input -> identical output.
 */
import {
  BODY_FORMS,
  ENERGY_SOURCES,
  LABELS,
  SPECIAL_SENSES,
  SURVIVAL_FEATURES,
} from "./constants";
import type { CreatureIdea, Creature, NovaAlternative } from "./types";
import { runSimulation } from "./simulator";

function rotate<T>(arr: readonly T[], value: T, offset: number): T {
  const i = arr.indexOf(value);
  const base = i < 0 ? 0 : i;
  return arr[(base + offset) % arr.length];
}

/** Build Nova's alternative creature from the committed one (deterministic). */
function novaCreature(committed: Creature): Creature {
  const mainFeature = rotate(SURVIVAL_FEATURES, committed.mainFeature, 3);
  let secondaryFeature = rotate(SURVIVAL_FEATURES, committed.secondaryFeature, 5);
  if (secondaryFeature === mainFeature) {
    secondaryFeature = rotate(SURVIVAL_FEATURES, mainFeature, 1);
  }
  return {
    name: "Glacite",
    bodyForm: rotate(BODY_FORMS, committed.bodyForm, 2),
    habitat: committed.habitat, // same world, different strategy
    energySource: rotate(ENERGY_SOURCES, committed.energySource, 1),
    mainFeature,
    secondaryFeature,
    specialSense: rotate(SPECIAL_SENSES, committed.specialSense, 1),
    colorPalette: "aurora-violet",
    personality: "clever",
    customFeature: undefined,
  };
}

export function generateNovaAlternative(idea: CreatureIdea): NovaAlternative {
  const creature = novaCreature(idea.creature);
  const results = runSimulation(creature);

  const strengths = Array.from(
    new Set(results.flatMap((r) => r.helpfulFeatures)),
  );
  const vulnerabilities = Array.from(
    new Set(results.flatMap((r) => r.vulnerabilities)),
  );

  // Guarantee at least one of each (never a superiority claim).
  if (strengths.length === 0) {
    strengths.push(`Leans on ${LABELS.feature[creature.mainFeature].toLowerCase()}`);
  }
  if (vulnerabilities.length === 0) {
    const attention = results.find((r) => r.fit !== "strong-fit");
    vulnerabilities.push(
      attention ? `May struggle with ${attention.label.toLowerCase()}` : "Untested in extreme cold",
    );
  }

  const strategy = `A ${LABELS.bodyForm[creature.bodyForm].toLowerCase()} creature that ${LABELS.energySource[
    creature.energySource
  ].toLowerCase()} and relies on ${LABELS.feature[creature.mainFeature].toLowerCase()}.`;

  const summary =
    `Nova's alternative takes a different approach from yours: ${strategy} ` +
    `It's one option to compare against — not automatically the right one.`;

  return { creature, strategy, strengths, vulnerabilities, summary };
}
