/**
 * Privacy-safe, pseudonymized pilot research export. By default it EXCLUDES
 * display names, guardian names, the parent PIN, raw prompt/reflection/creation
 * content, and open-ended comments. It uses a positional anonymous id (L1, L2…)
 * that does not encode the real learner id or name. Open comments are included
 * only with explicit consent. The PIN is never included. No network.
 */
import type { AppState, ParentProfile } from "@/lib/data/types";
import { linkedLearners } from "@/lib/parent/dashboard";
import { bandForAge } from "@/lib/data/bands";

export const PILOT_EXPORT_VERSION = 1;

export interface PilotExportRow {
  anonymousLearnerId: string;
  ageBand: string;
  supportLevel: string;
  missionType: string;
  completionDate: string;
  completionStatus: string;
  hintsUsed: number;
  revisionCount: number;
  feedbackSkipped: boolean;
  enjoyment: number | "";
  clearInstructions: number | "";
  feltLikeMine: number | "";
  helpAmount: string;
  thinkingEffort: string;
  wouldContinue: string;
  parentUseAgain: string;
  parentPurposeClear: number | "";
  parentEvidenceUseful: number | "";
  parentRetainedOwnership: number | "";
  parentMainConcern: string;
  learnerComment?: string;
  parentComment?: string;
}

export interface PilotExport {
  formatVersion: number;
  exportedAt: string;
  note: string;
  includesComments: boolean;
  rows: PilotExportRow[];
}

const NOTE =
  "Pseudonymized export for a supervised product pilot. Descriptive self-report only — NOT a cognitive, intelligence, or ability assessment. Contains no names or PINs.";

export function buildPilotExport(
  state: AppState,
  parent: ParentProfile,
  opts: { includeComments?: boolean; now?: string } = {},
): PilotExport {
  const includeComments = Boolean(opts.includeComments);
  const learners = linkedLearners(parent, state.learners)
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id));
  // Positional anonymous ids — do not encode the real id or the display name.
  const anon = new Map(learners.map((l, i) => [l.id, `L${i + 1}`]));

  const rows: PilotExportRow[] = [];
  for (const learner of learners) {
    const band = bandForAge(learner.age);
    const parentFb = state.pilotFeedback.find(
      (f) => f.learnerId === learner.id && f.feedbackType === "parent",
    )?.parentResponse;
    const artifacts = state.artifacts
      .filter((a) => a.learnerId === learner.id)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    for (const art of artifacts) {
      const evForMission = state.evidence.filter(
        (e) => e.learnerId === learner.id && e.missionId === art.missionId,
      );
      const learnerFb = state.pilotFeedback.find(
        (f) => f.id === `lf_${art.id}` && f.learnerResponse,
      )?.learnerResponse;

      const row: PilotExportRow = {
        anonymousLearnerId: anon.get(learner.id)!,
        ageBand: band,
        supportLevel: learner.defaultSupportLevel,
        missionType: art.promptQuest ? "prompt-quest" : art.frostclaw ? "frostclaw" : "creation",
        completionDate: art.createdAt.slice(0, 10),
        completionStatus: "completed",
        hintsUsed: evForMission.filter((e) => e.type === "hint-requested").length,
        revisionCount: evForMission.filter((e) => e.type === "project-iterated").length,
        feedbackSkipped: !learnerFb,
        enjoyment: learnerFb?.enjoyment ?? "",
        clearInstructions: learnerFb?.clearInstructions ?? "",
        feltLikeMine: learnerFb?.feltLikeMine ?? "",
        helpAmount: learnerFb?.helpAmount ?? "",
        thinkingEffort: learnerFb?.thinkingEffort ?? "",
        wouldContinue: learnerFb?.wouldContinue ?? "",
        parentUseAgain: parentFb?.useAgain ?? "",
        parentPurposeClear: parentFb?.purposeClear ?? "",
        parentEvidenceUseful: parentFb?.evidenceUseful ?? "",
        parentRetainedOwnership: parentFb?.retainedOwnership ?? "",
        parentMainConcern: parentFb?.mainConcern ?? "",
      };
      if (includeComments) {
        row.learnerComment = learnerFb?.comment ?? "";
        row.parentComment = parentFb?.comment ?? "";
      }
      rows.push(row);
    }
  }

  return {
    formatVersion: PILOT_EXPORT_VERSION,
    exportedAt: opts.now ?? new Date().toISOString(),
    note: NOTE,
    includesComments: includeComments,
    rows,
  };
}

const BASE_COLUMNS: (keyof PilotExportRow)[] = [
  "anonymousLearnerId", "ageBand", "supportLevel", "missionType", "completionDate",
  "completionStatus", "hintsUsed", "revisionCount", "feedbackSkipped",
  "enjoyment", "clearInstructions", "feltLikeMine", "helpAmount", "thinkingEffort", "wouldContinue",
  "parentUseAgain", "parentPurposeClear", "parentEvidenceUseful", "parentRetainedOwnership", "parentMainConcern",
];

/** Leading characters a spreadsheet may interpret as a formula. */
const FORMULA_LEAD = /^[=+\-@\t\r]/;

function csvCell(v: unknown): string {
  let s = String(v ?? "");
  // Neutralize CSV formula injection: a cell beginning with =, +, -, @, tab, or
  // carriage return can execute in Excel/Sheets. Prefix with an apostrophe so
  // the value renders as text; the visible content is preserved after it.
  if (FORMULA_LEAD.test(s)) s = `'${s}`;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Stable-header CSV. Comment columns are appended only when present. */
export function toPilotCsv(exp: PilotExport): string {
  const columns = exp.includesComments
    ? [...BASE_COLUMNS, "learnerComment" as const, "parentComment" as const]
    : BASE_COLUMNS;
  const header = columns.join(",");
  const lines = exp.rows.map((r) => columns.map((c) => csvCell((r as unknown as Record<string, unknown>)[c])).join(","));
  return [header, ...lines].join("\n");
}
