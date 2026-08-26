/**
 * Shared input shape for recording an evidence event. Kept in its own
 * framework-agnostic module so both the client provider and pure helpers
 * (e.g. setupDraft.ts) can use it without importing client code.
 */
import type { EvidenceEventType, LearningDomain } from "./constants";
import type { Metadata } from "./types";

export interface RecordEvidenceInput {
  learnerId: string;
  missionId: string;
  domain: LearningDomain;
  type: EvidenceEventType;
  metadata?: Metadata;
  timestamp?: string;
}
