/**
 * Class/standard (5–12) and board tags for every concept, kept separate from
 * the concept literals so the library stays readable. Ranges reflect where a
 * topic typically appears in the CBSE/ICSE syllabus for classes 5–12; both
 * boards share these core topics, so `boards` is CBSE+ICSE throughout.
 */
import { BOARDS, type Board } from "./types";

export interface GradeTag {
  classMin: number;
  classMax: number;
  boards: Board[];
}

const BOTH = BOARDS; // ["CBSE", "ICSE"]

/** Applied to any concept missing an explicit tag (e.g. the fallback lesson). */
export const DEFAULT_GRADE: GradeTag = { classMin: 5, classMax: 12, boards: BOTH };

function g(classMin: number, classMax: number): GradeTag {
  return { classMin, classMax, boards: BOTH };
}

export const CLASS_TAGS: Record<string, GradeTag> = {
  // Maths
  fractions: g(5, 6),
  "integers-number-line": g(6, 7),
  "linear-equations": g(7, 8),
  "pythagorean-theorem": g(9, 10),
  percentages: g(7, 8),
  "area-perimeter": g(6, 7),
  angles: g(6, 7),
  averages: g(7, 8),
  ratio: g(6, 7),
  "place-value": g(5, 5),
  probability: g(8, 10),
  "profit-and-loss": g(7, 8),
  // Science
  photosynthesis: g(7, 8),
  gravity: g(9, 9),
  "electric-circuits": g(6, 8),
  "states-of-matter": g(6, 9),
  "food-chain": g(6, 8),
  "human-circulation": g(7, 10),
  "forces-friction": g(8, 9),
  "solar-system": g(6, 8),
  "sound-waves": g(8, 9),
  "digestive-system": g(7, 7),
  "cell-structure": g(8, 8),
  "reflection-of-light": g(7, 8),
  "atoms-and-molecules": g(9, 9),
  respiration: g(7, 7),
  // History
  "timeline-of-civilizations": g(6, 6),
  "ancient-egypt": g(6, 11),
  "roman-empire": g(6, 11),
  "industrial-revolution": g(9, 10),
  "world-wars": g(9, 10),
  "age-of-exploration": g(8, 8),
  renaissance: g(8, 11),
  "athenian-democracy": g(6, 11),
  "history-of-computing": g(8, 10),
  "indus-valley": g(6, 6),
  "mughal-empire": g(7, 7),
  "indian-independence": g(8, 10),
  "french-revolution": g(9, 9),
  // Geography
  "continents-oceans": g(6, 6),
  "water-cycle": g(6, 7),
  volcanoes: g(7, 7),
  "layers-of-earth": g(7, 7),
  "climate-zones": g(5, 7),
  rivers: g(7, 9),
  "atmosphere-layers": g(7, 11),
  "latitude-longitude": g(6, 6),
  biomes: g(7, 8),
  "rocks-and-soil": g(7, 7),
  earthquakes: g(7, 7),
  "indian-monsoon": g(9, 9),
  "natural-resources": g(8, 8),
  // AI & Technology
  "ai-concepts-start-here": g(5, 12),
  "ai-data-and-patterns": g(5, 12),
  "rules-vs-machine-learning": g(6, 12),
  "training-and-testing-ai": g(7, 12),
  "prompt-construction-ai": g(5, 12),
  "ai-hallucinations-and-verification": g(6, 12),
  "ai-bias-and-fairness": g(7, 12),
  "ai-product-design": g(8, 12),
};

/** "Class 6" or "Class 6–7". */
export function classLabel(min: number, max: number): string {
  return min === max ? `Class ${min}` : `Class ${min}–${max}`;
}

/** "CBSE · ICSE". */
export function boardsLabel(boards: Board[]): string {
  return boards.join(" · ");
}
