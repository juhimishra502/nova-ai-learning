/**
 * "Explain Anything" tutor — data model.
 *
 * A local, offline knowledge base of academic and AI-literacy concepts, each
 * taught through a self-contained animated visual and
 * a predict → explore → check flow (the pedagogy the app already uses in the
 * learning lab). Everything here is plain serialisable data + pure helpers: no
 * network, no external assets — the whole feature works with the app's strict
 * offline CSP.
 */

export type ExplainSubject =
  | "Maths"
  | "Science"
  | "History"
  | "Geography"
  | "AI & Technology";

/** School boards this library aligns its class tags to. CBSE and ICSE share
 *  almost all core topics across classes 5–12. */
export type Board = "CBSE" | "ICSE";

export const BOARDS: Board[] = ["CBSE", "ICSE"];

export const EXPLAIN_SUBJECTS: ExplainSubject[] = [
  "Maths",
  "Science",
  "History",
  "Geography",
  "AI & Technology",
];

/**
 * The visual kinds `ExplainVisual` knows how to draw, all inline SVG/CSS. Some
 * are bespoke (fraction, triangle…), several are PARAMETERISED so one kind
 * serves many concepts via `visualData` (cycle, timeline, map, layered, bars).
 * `genericDiagram` backs the universal fallback for un-catalogued concepts.
 */
export type ExplainVisualKind =
  // Maths / data
  | "fraction"
  | "numberLine"
  | "barChart"
  | "rectangleArea"
  | "angle"
  | "percentBar"
  | "balance"
  | "triangle"
  // Science
  | "leaf"
  | "orbit"
  | "circuit"
  | "statesOfMatter"
  | "forcesArrows"
  | "bodyDiagram"
  | "waves"
  // Parameterised, cross-subject
  | "cycle"
  | "timeline"
  | "map"
  | "layeredDiagram"
  | "globeGrid"
  // Fallback
  | "genericDiagram";

/** A single multiple-choice item (prediction or retrieval check). */
export interface Quiz {
  question: string;
  options: string[];
  /** Index into `options` of the correct answer. */
  answer: number;
  explanation: string;
}

/** Slider/toggle configuration for the interactive "explore" stage. Every
 *  concept exposes ONE control that drives its visual. */
export interface ControlConfig {
  label: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  /** Optional value template, `{v}` replaced by the current value, e.g.
   *  "{v}/8", "x = {v}", "{v}%". When absent the raw number is shown. */
  format?: string;
  /** When true the control renders as an on/off toggle (used by `circuit`). */
  toggle?: boolean;
}

// --- Parameterised visual payloads ----------------------------------------

export interface CycleData {
  title: string;
  /** Ordered stages drawn around a loop; the control highlights one. */
  nodes: string[];
}

export interface TimelineData {
  /** Chronological events; the control scrubs which one is highlighted. */
  events: { year: string; label: string }[];
}

export interface MapData {
  title: string;
  /** Labelled markers placed on a stylised map (0–100 coordinate space). */
  regions: { label: string; x: number; y: number; color?: string }[];
  style?: "pins" | "bands" | "continents";
}

export interface LayeredData {
  title: string;
  /** Layers drawn top→bottom (or outside→in when radial). */
  layers: { label: string; color: string }[];
  orientation?: "vertical" | "radial";
}

export interface BarChartData {
  title: string;
  bars: { label: string; value: number }[];
  unit?: string;
}

export interface GenericData {
  /** The raw learner query, echoed into the fallback diagram. */
  query: string;
  /** Three short step labels shown in the generic diagram (subject-tailored). */
  steps?: string[];
}

/** Optional kind-specific payload. Only the field matching `visualKind` is read. */
export interface ExplainVisualData {
  cycle?: CycleData;
  timeline?: TimelineData;
  map?: MapData;
  layered?: LayeredData;
  barChart?: BarChartData;
  generic?: GenericData;
}

export interface ExplainConcept {
  id: string;
  subject: ExplainSubject;
  title: string;
  /** Decorative emoji (rendered `aria-hidden`). */
  icon: string;
  visualKind: ExplainVisualKind;
  /** Search terms/synonyms used to match a free-text request to this concept. */
  keywords: string[];
  /** One-line "what it is". */
  summary: string;
  /** One-line "why it matters". */
  whyItMatters: string;
  /** Intuition hook shown before the visual. */
  hook: string;
  prediction: Quiz;
  /** Exactly three explanation steps. */
  steps: [string, string, string];
  control: ControlConfig;
  check: Quiz;
  visualData?: ExplainVisualData;
  /** Typical class/standard range where this is taught (5–12 inclusive). */
  classMin: number;
  classMax: number;
  /** Boards whose class 5–12 syllabus includes this concept. */
  boards: Board[];
}

/** A concept as authored in the library, before class/board tags are merged in
 *  from the grade map. Keeps the big concept literals free of tag boilerplate. */
export type RawConcept = Omit<ExplainConcept, "classMin" | "classMax" | "boards">;
