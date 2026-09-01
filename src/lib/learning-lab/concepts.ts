export type LearningConceptId =
  | "fractions"
  | "linear-equations"
  | "pythagorean-theorem"
  | "photosynthesis"
  | "gravity"
  | "electric-circuits";

export type LearningSubject = "Maths" | "Science";
export type ConceptVisualKind =
  | "fraction"
  | "balance"
  | "triangle"
  | "leaf"
  | "orbit"
  | "circuit";

export interface LearningConcept {
  id: LearningConceptId;
  subject: LearningSubject;
  title: string;
  icon: string;
  visualKind: ConceptVisualKind;
  hook: string;
  prediction: {
    question: string;
    options: string[];
    answer: number;
    explanation: string;
  };
  steps: [string, string, string];
  controlLabel: string;
  check: {
    question: string;
    options: string[];
    answer: number;
    explanation: string;
  };
}

export const LEARNING_CONCEPTS: Record<LearningConceptId, LearningConcept> = {
  fractions: {
    id: "fractions",
    subject: "Maths",
    title: "Fractions",
    icon: "🍕",
    visualKind: "fraction",
    hook: "Turn one whole into equal parts, then connect the picture to the numbers.",
    prediction: {
      question: "A pizza has 8 equal slices. If 4 are highlighted, what fraction is highlighted?",
      options: ["4/8", "4/4", "8/4"],
      answer: 0,
      explanation: "The denominator counts all 8 equal parts; the numerator counts the 4 highlighted parts.",
    },
    steps: [
      "Start with one whole split into equal pieces.",
      "The denominator tells how many equal pieces make the whole.",
      "The numerator tells how many of those pieces we are talking about.",
    ],
    controlLabel: "Highlighted slices",
    check: {
      question: "Which fraction represents 6 highlighted slices out of 8 equal slices?",
      options: ["6/8", "8/6", "2/8"],
      answer: 0,
      explanation: "There are 8 equal slices in total and 6 are highlighted, so the fraction is 6/8, which simplifies to 3/4.",
    },
  },
  "linear-equations": {
    id: "linear-equations",
    subject: "Maths",
    title: "Linear equations",
    icon: "⚖️",
    visualKind: "balance",
    hook: "Treat an equation like a balanced scale: whatever you do to one side, do to the other.",
    prediction: {
      question: "If x + 3 = 7, what must x be?",
      options: ["4", "7", "10"],
      answer: 0,
      explanation: "Subtract 3 from both sides. The balance stays equal and x becomes 4.",
    },
    steps: [
      "An equals sign means the two sides have the same value.",
      "Undo +3 by subtracting 3 from both sides.",
      "Check the result: 4 + 3 equals 7, so the balance is level.",
    ],
    controlLabel: "Value of x",
    check: {
      question: "Solve x + 5 = 12.",
      options: ["7", "12", "17"],
      answer: 0,
      explanation: "Subtract 5 from both sides: x = 12 − 5 = 7.",
    },
  },
  "pythagorean-theorem": {
    id: "pythagorean-theorem",
    subject: "Maths",
    title: "Pythagorean theorem",
    icon: "📐",
    visualKind: "triangle",
    hook: "For a right triangle, the areas of the two smaller squares add to the largest square.",
    prediction: {
      question: "A right triangle has shorter sides 3 and 4. What is the hypotenuse?",
      options: ["5", "6", "7"],
      answer: 0,
      explanation: "3² + 4² = 9 + 16 = 25, and √25 = 5.",
    },
    steps: [
      "Find the right angle; the opposite side is the hypotenuse c.",
      "Square the shorter sides and add them: a² + b².",
      "Take the square root to find c. For 3 and 4, c = 5.",
    ],
    controlLabel: "Length of side a",
    check: {
      question: "If a = 5 and b = 12, what is c?",
      options: ["13", "17", "7"],
      answer: 0,
      explanation: "5² + 12² = 25 + 144 = 169, and √169 = 13.",
    },
  },
  photosynthesis: {
    id: "photosynthesis",
    subject: "Science",
    title: "Photosynthesis",
    icon: "🌿",
    visualKind: "leaf",
    hook: "Follow light energy as a plant uses carbon dioxide and water to make glucose and release oxygen.",
    prediction: {
      question: "Which input supplies the energy for photosynthesis?",
      options: ["Light", "Oxygen", "Glucose"],
      answer: 0,
      explanation: "Chlorophyll captures light energy. The plant uses that energy to build glucose.",
    },
    steps: [
      "Carbon dioxide enters the leaf, while water arrives from the roots.",
      "Chlorophyll in chloroplasts captures light energy.",
      "The plant makes glucose and releases oxygen. The animation is a model, not a scale drawing.",
    ],
    controlLabel: "Light intensity",
    check: {
      question: "Which pair is produced by photosynthesis?",
      options: ["Glucose and oxygen", "Water and carbon dioxide", "Light and minerals"],
      answer: 0,
      explanation: "Using light energy, the process rearranges carbon dioxide and water into glucose and oxygen.",
    },
  },
  gravity: {
    id: "gravity",
    subject: "Science",
    title: "Gravity",
    icon: "🪐",
    visualKind: "orbit",
    hook: "Change a planet’s mass and watch how gravitational pull affects a nearby object.",
    prediction: {
      question: "If a planet’s mass increases while distance stays the same, what happens to gravitational pull?",
      options: ["It becomes stronger", "It becomes weaker", "It disappears"],
      answer: 0,
      explanation: "At the same distance, greater mass produces a stronger gravitational force.",
    },
    steps: [
      "Every object with mass attracts other objects with mass.",
      "More mass means stronger attraction when distance is unchanged.",
      "Greater distance weakens the attraction. The orbit here is a simplified visual model.",
    ],
    controlLabel: "Planet mass",
    check: {
      question: "What usually happens to gravitational pull when two objects move farther apart?",
      options: ["It becomes weaker", "It becomes stronger", "It stays identical"],
      answer: 0,
      explanation: "Gravitational force decreases as the distance between objects increases.",
    },
  },
  "electric-circuits": {
    id: "electric-circuits",
    subject: "Science",
    title: "Electric circuits",
    icon: "💡",
    visualKind: "circuit",
    hook: "Open and close a circuit to see why current needs a complete path.",
    prediction: {
      question: "What happens to the lamp when the switch closes the circuit?",
      options: ["It lights", "It vanishes", "The battery stops existing"],
      answer: 0,
      explanation: "Closing the switch completes the conducting path, so current can flow through the lamp.",
    },
    steps: [
      "A battery provides a potential difference that can drive charge around a circuit.",
      "A closed conducting path allows current to flow through the components.",
      "Opening the switch breaks the path, so the lamp turns off.",
    ],
    controlLabel: "Circuit switch",
    check: {
      question: "Why is a lamp off in an open circuit?",
      options: ["The conducting path is broken", "There are too many complete paths", "The lamp has no material"],
      answer: 0,
      explanation: "An open switch creates a gap, so there is no complete path for current.",
    },
  },
};

export const LEARNING_CONCEPT_LIST = Object.values(LEARNING_CONCEPTS);

export function detectLearningConcept(input: string): LearningConcept | null {
  const value = input.toLowerCase();
  if (/\b(fraction|fractions|numerator|denominator)\b/.test(value)) return LEARNING_CONCEPTS.fractions;
  if (/\b(linear equation|linear equations|solve for x|algebraic equation)\b/.test(value)) return LEARNING_CONCEPTS["linear-equations"];
  if (/\b(pythagoras|pythagorean|right triangle|hypotenuse)\b/.test(value)) return LEARNING_CONCEPTS["pythagorean-theorem"];
  if (/\b(photosynthesis|how plants make food)\b/.test(value)) return LEARNING_CONCEPTS.photosynthesis;
  if (/\b(gravity|gravitational|orbit)\b/.test(value)) return LEARNING_CONCEPTS.gravity;
  if (/\b(electric circuit|electric circuits|circuit|circuits|current and voltage)\b/.test(value)) return LEARNING_CONCEPTS["electric-circuits"];
  return null;
}

export function looksLikeLearningRequest(input: string): boolean {
  return /\b(learn|understand|explain|teach|study|visuali[sz]e|maths?|mathematics|science|concept)\b/i.test(input);
}
