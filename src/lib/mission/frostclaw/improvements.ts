/**
 * Deterministic diff between the committed design and the current design.
 * Used to record what the learner kept / changed / rejected and to decide
 * whether an "approach changed" (so we only record that evidence when true).
 */
import { LABELS } from "./constants";
import type {
  ChangeRecord,
  Creature,
  CreatureIdea,
  Improvements,
  NovaAlternative,
} from "./types";

type DesignField = keyof Pick<
  Creature,
  | "bodyForm"
  | "habitat"
  | "energySource"
  | "mainFeature"
  | "secondaryFeature"
  | "specialSense"
  | "personality"
>;

const FIELD_LABELS: Record<DesignField, string> = {
  bodyForm: "Body form",
  habitat: "Habitat",
  energySource: "Energy source",
  mainFeature: "Main feature",
  secondaryFeature: "Secondary feature",
  specialSense: "Special sense",
  personality: "Personality",
};

/** Fields that constitute a change of survival *approach*. */
const APPROACH_FIELDS: DesignField[] = [
  "bodyForm",
  "energySource",
  "mainFeature",
  "secondaryFeature",
];

function valueLabel(field: DesignField, c: Creature): string {
  switch (field) {
    case "bodyForm":
      return LABELS.bodyForm[c.bodyForm];
    case "habitat":
      return LABELS.habitat[c.habitat];
    case "energySource":
      return LABELS.energySource[c.energySource];
    case "mainFeature":
      return LABELS.feature[c.mainFeature];
    case "secondaryFeature":
      return LABELS.feature[c.secondaryFeature];
    case "specialSense":
      return LABELS.sense[c.specialSense];
    case "personality":
      return LABELS.personality[c.personality];
  }
}

/** True if the survival approach changed between two creatures. */
export function approachChanged(a: Creature, b: Creature): boolean {
  return APPROACH_FIELDS.some((f) => a[f] !== b[f]);
}

export function computeImprovements(
  committed: CreatureIdea,
  current: Creature,
  reasonForMainChange: string,
  nova?: NovaAlternative,
): Improvements {
  const before = committed.creature;
  const kept: string[] = [];
  const changed: ChangeRecord[] = [];

  (Object.keys(FIELD_LABELS) as DesignField[]).forEach((field) => {
    if (before[field] === current[field]) {
      kept.push(`${FIELD_LABELS[field]}: ${valueLabel(field, before)}`);
    } else {
      changed.push({
        field: FIELD_LABELS[field],
        from: valueLabel(field, before),
        to: valueLabel(field, current),
      });
    }
  });

  const newFeatures: string[] = [];
  if (current.customFeature && current.customFeature.trim()) {
    if (before.customFeature?.trim() !== current.customFeature.trim()) {
      newFeatures.push(current.customFeature.trim());
    }
  }

  // Nova ideas the learner did NOT adopt (kept their own instead).
  const rejectedNovaIdeas: string[] = [];
  if (nova) {
    const n = nova.creature;
    if (current.energySource !== n.energySource)
      rejectedNovaIdeas.push(`Nova's energy: ${LABELS.energySource[n.energySource]}`);
    if (current.mainFeature !== n.mainFeature)
      rejectedNovaIdeas.push(`Nova's main feature: ${LABELS.feature[n.mainFeature]}`);
    if (current.bodyForm !== n.bodyForm)
      rejectedNovaIdeas.push(`Nova's body form: ${LABELS.bodyForm[n.bodyForm]}`);
  }

  return {
    kept,
    changed,
    rejectedNovaIdeas,
    newFeatures,
    reasonForMainChange: reasonForMainChange.trim(),
    approachChanged: approachChanged(before, current),
  };
}
