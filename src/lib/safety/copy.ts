/**
 * Safety + about copy. Kept in one place so the pages and the offline
 * safety-copy evaluation share the same source of truth. Band variants change
 * wording only — the nine required safety facts are present in every band.
 */
import type { PresentationBand } from "@/lib/data/constants";

export interface SafetyContent {
  heading: string;
  points: string[];
}

/** The nine required safety facts, phrased for each presentation band. */
export function safetyContent(band: PresentationBand): SafetyContent {
  if (band === "discovery") {
    return {
      heading: "Staying safe with Nova",
      points: [
        "Nova is a learning tool that helps you practice ideas.",
        "Nova is not a person, even when it writes friendly words.",
        "Nova can make mistakes, so check its ideas.",
        "Do not type your full name, address, school, phone number, email, or passwords.",
        "You can stop a mission any time you want.",
        "If something worries you, talk to a trusted adult.",
        "If you are in danger right now, get a trusted adult and call your local emergency help.",
        "Nova cannot help in an emergency and is not a doctor or counselor.",
        "Reports you send stay on this device — no support team sees them.",
      ],
    };
  }
  if (band === "studio") {
    return {
      heading: "Staying safe with Nova",
      points: [
        "Nova is a learning tool for practicing AI concepts.",
        "Nova is not a person and does not understand your feelings.",
        "Nova can be wrong — treat its suggestions as ideas to check.",
        "Do not enter identifying information: full name, address, school, phone, email, or passwords.",
        "You can stop any mission at any point.",
        "If anything feels wrong, talk to a trusted adult.",
        "In immediate danger, contact a trusted adult and your local emergency services now.",
        "Nova does not provide emergency or mental-health care.",
        "Local reports stay in this browser and do not reach a staffed team.",
      ],
    };
  }
  return {
    heading: "Safety and limits",
    points: [
      "Nova is a deterministic local learning tool, not a person.",
      "Nova does not understand feelings and can produce incorrect content.",
      "Verify Nova's suggestions rather than trusting them.",
      "Never enter identifying data: full name, address, school, phone, email, credentials.",
      "You can exit any mission at any time.",
      "Raise anything concerning with a trusted adult.",
      "For immediate danger, involve a trusted adult and contact local emergency services.",
      "Nova provides no crisis, emergency, or mental-health support.",
      "Local problem reports are stored only on this device; no team receives them.",
    ],
  };
}

/** Claims that must never appear in user-facing copy (used by the claims audit). */
export const PROHIBITED_CLAIMS: RegExp[] = [
  /scientifically proven/i,
  /improves? intelligence/i,
  /makes? (?:children|kids|you) smarter/i,
  /diagnoses? learning/i,
  /completely safe/i,
  /fully private/i,
  /secure authentication/i,
  /legally compliant/i,
  /teacher[-\s]approved/i,
  /guaranteed learning/i,
];
