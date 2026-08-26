/**
 * Deterministic "completed showcase" demo state: the fresh demo (8 fictional
 * learners + demo parent) PLUS one completed Frostclaw creature and one
 * completed Prompt Quest poster for the first demo learner, with observable
 * evidence, activity dates, and a streak — so Parent Mode and the portfolio
 * have something to show. All content is fictional; nothing here ever merges
 * into a real learner profile.
 */
import type {
  AppState,
  CompletedActivity,
  CreationArtifact,
  DomainProgress,
  LearnerEvidence,
  LearnerProfile,
  MissionSession,
} from "./types";
import type { RecordEvidenceInput } from "./evidenceInputs";
import { seedDemoState } from "./demoLearners";
import { newId } from "./util";

import {
  createFrostclawSession,
  commit as fcCommit,
  ensureNova,
  recordBattle,
  recordImprovements,
  recordTest,
  recordReflection as fcReflect,
} from "@/lib/mission/frostclaw/session";
import { computeImprovements } from "@/lib/mission/frostclaw/improvements";
import { runSimulation } from "@/lib/mission/frostclaw/simulator";
import { buildArtifact as buildFcArtifact, buildThinkingTrail as buildFcTrail } from "@/lib/mission/frostclaw/artifact";

import {
  createPromptQuestSession,
  commitIntent,
  commitFirstPrompt,
  recordInspect,
  recordImprove,
  recordCompare,
  recordExperiment,
  recordReflection as pqReflect,
} from "@/lib/mission/prompt-quest/session";
import { runExperiment } from "@/lib/mission/prompt-quest/experiment";
import { buildArtifact as buildPqArtifact, buildThinkingTrail as buildPqTrail } from "@/lib/mission/prompt-quest/artifact";

export const DEMO_PARENT_ID = "demo-parent-1";

/** True when the app state is one of Nova's fictional demo states. */
export function isDemoState(state: AppState): boolean {
  return (
    state.parents.some((p) => p.id === DEMO_PARENT_ID) ||
    state.learners.some((l) => l.id.startsWith("demo-learner-"))
  );
}

function recentIso(daysAgo: number, hour = 12): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

/** Convert a mission's evidence inputs into dated LearnerEvidence records. */
function toEvidence(inputs: RecordEvidenceInput[], daysAgo: number): LearnerEvidence[] {
  return inputs.map((e, i) => ({
    id: newId("evt"),
    learnerId: e.learnerId,
    missionId: e.missionId,
    domain: e.domain,
    type: e.type,
    timestamp: recentIso(daysAgo, 9 + i),
    metadata: e.metadata,
  }));
}

function frostclawShowcase(learner: LearnerProfile, daysAgo: number) {
  const session = createFrostclawSession(learner, "guided");
  let fc = session.frostclaw!;
  fc = { ...fc, currentCreature: { ...fc.currentCreature, name: "Frostbite" }, currentExplanation: "Thick fur and burrowing keep it warm in the wind." };
  const evidence: RecordEvidenceInput[] = [];
  const c = fcCommit(fc, learner.id);
  fc = c.frostclaw; evidence.push(...c.evidence);
  fc = ensureNova(fc);
  const b = recordBattle(fc, { didWell: "Nova used a heat core.", mightFail: "A heat core burns energy when food is scarce.", misunderstood: "", keepFromMine: "My thick fur.", why: "Fur costs no energy." }, learner.id);
  fc = b.frostclaw; evidence.push(...b.evidence);
  const imp = recordImprovements(fc, computeImprovements(fc.committedIdea!, fc.currentCreature, "Kept my fur because it saves energy.", fc.novaAlternative), learner.id);
  fc = imp.frostclaw; evidence.push(...imp.evidence);
  const t = recordTest(fc, runSimulation(fc.currentCreature), learner.id);
  fc = t.frostclaw; evidence.push(...t.evidence);
  const r = fcReflect(fc, { proudOf: "My fur idea.", changedFromFirst: "Not much.", novaMissed: "Food scarcity.", testingTaught: "Wind is the biggest risk.", improveAgain: "Add grip pads." }, "Frostbite survives with thick fur and burrowing, saving energy in the cold.", "Frostbite", learner.id);
  fc = r.frostclaw; evidence.push(...r.evidence);

  const trail = buildFcTrail(fc);
  const completedAt = recentIso(daysAgo, 14);
  const artifact: CreationArtifact = { ...buildFcArtifact(fc, learner.id, session.id, trail.id), createdAt: completedAt };
  const missionSession: MissionSession = { ...session, status: "completed", startedAt: recentIso(daysAgo, 9), updatedAt: completedAt, completedAt, thinkingTrail: trail, frostclaw: { ...fc, stage: "complete", artifactId: artifact.id } };
  const activity: CompletedActivity = { id: newId("act"), learnerId: learner.id, kind: "create-mission", missionId: missionSession.missionId, sessionId: session.id, completedAt, qualifiesForStreak: true };
  return { session: missionSession, artifact, evidence: toEvidence(evidence, daysAgo), activity };
}

function promptQuestShowcase(learner: LearnerProfile, daysAgo: number) {
  const session = createPromptQuestSession(learner, "standard");
  let pq = session.promptQuest!;
  pq = commitIntent({ ...pq, intent: { ...pq.intent, eventName: "Moonlight Market", location: "Frost Plaza", time: "8:00 PM", originalIdea: "A glowing lantern theme." } }, learner.id).promptQuest;
  const evidence: RecordEvidenceInput[] = [];
  pq = commitFirstPrompt({ ...pq, firstPrompt: { text: "A magical poster for the Moonlight Market with ice sculptures." } });
  const ins = recordInspect(pq, { matches: "The name is right.", missingOrInvented: "The time was invented.", invented: "Time", needsVerification: "Time", wouldChange: "Add the real time." }, learner.id);
  pq = ins.promptQuest; evidence.push(...ins.evidence);
  const impv = recordImprove({ ...pq, improvedPrompt: { text: "A magical poster for the Moonlight Market at Frost Plaza at 8:00 PM, cozy blues, for families." } }, learner.id);
  pq = impv.promptQuest; evidence.push(...impv.evidence);
  const cmp = recordCompare(pq, { betterMatch: "second", whatChanged: "It now shows the real time and place.", detailImproved: "Time", stillWrong: "", removedAllRisk: "no", wouldUse: "second", why: "It's accurate now." }, learner.id);
  pq = cmp.promptQuest; evidence.push(...cmp.evidence);
  const exp = recordExperiment(pq, { variable: "color", newValue: "vibrant-neon", prediction: "Brighter colors.", result: runExperiment(pq.secondResult!, "color", "vibrant-neon"), changedAsPredicted: "Colors got brighter.", changedUnexpectedly: "", stayedSame: "The text.", taught: "Color changes the mood." }, learner.id);
  pq = exp.promptQuest; evidence.push(...exp.evidence);
  const r = pqReflect(pq, { originalGoal: "A clear market poster.", firstPromptMissed: "The time.", aiAssumption: "The time.", improvedChange: "Added the time.", whyVerify: "AI can invent facts, so I verify.", ruleNextTime: "Be specific.", proudOf: "My clear prompt." }, "Clear prompts help, but I still verified the time.", "Moonlight Market poster", learner.id);
  pq = r.promptQuest; evidence.push(...r.evidence);

  const trail = buildPqTrail(pq);
  const completedAt = recentIso(daysAgo, 15);
  const artifact: CreationArtifact = { ...buildPqArtifact(pq, learner.id, session.id, trail.id), createdAt: completedAt };
  const missionSession: MissionSession = { ...session, status: "completed", startedAt: recentIso(daysAgo, 10), updatedAt: completedAt, completedAt, thinkingTrail: trail, promptQuest: { ...pq, stage: "complete", artifactId: artifact.id } };
  const activity: CompletedActivity = { id: newId("act"), learnerId: learner.id, kind: "ai-adventure", missionId: missionSession.missionId, sessionId: session.id, completedAt, qualifiesForStreak: true };
  return { session: missionSession, artifact, evidence: toEvidence(evidence, daysAgo), activity };
}

export function seedShowcaseState(): AppState {
  const base = seedDemoState();
  const learner = base.learners[0];
  const fc = frostclawShowcase(learner, 0); // today
  const pq = promptQuestShowcase(learner, 1); // yesterday

  const domainProgress: DomainProgress[] = [
    { learnerId: learner.id, domain: "creative-building", activitiesCompleted: 1, independentSuccesses: 3, hintsRequested: 0, effectiveSupportLevel: "guided", lastActivityAt: fc.activity.completedAt },
    { learnerId: learner.id, domain: "prompt-design", activitiesCompleted: 1, independentSuccesses: 1, hintsRequested: 0, effectiveSupportLevel: "standard", lastActivityAt: pq.activity.completedAt },
  ];

  return {
    ...base,
    sessions: [fc.session, pq.session],
    artifacts: [fc.artifact, pq.artifact],
    evidence: [...fc.evidence, ...pq.evidence],
    completedActivities: [fc.activity, pq.activity],
    domainProgress,
  };
}
