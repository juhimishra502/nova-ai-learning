# Nova — Personalization Model (Chunk 2)

This document describes the data foundation for personalizing Nova to learners
aged **12–18**. It is a *data + pure-logic* layer only: there are no onboarding
screens, no mission UI, and no live AI in this chunk.

**Design commitments (non-negotiable):**

- No learner is labelled smart, weak, or a fixed "type".
- There is **no IQ / intelligence / cognitive-ability score** anywhere.
- **Age sets presentation, never ability.** Skill support comes from the
  learner's own choice and from observable evidence.
- Every personalization and adaptation decision is **explainable** in plain
  language.
- Accessibility changes presentation, **never conceptual difficulty**.

---

## 1. Learner model

A `LearnerProfile` (`src/lib/data/types.ts`) holds:

| Field | Notes |
| --- | --- |
| `id`, `displayName` | No full birth date is ever stored — only `age`. |
| `age` (12–18) | Sets the **initial presentation band** only. |
| `schoolClass` | Free-text grade/class label. |
| `preferredLanguage` | BCP-47-ish string. |
| `interests` | Free-form tags. |
| `preferredProjectFormats` | From the 8 project formats. |
| `experience` (`ExperienceProfile`) | Self-reported AI + coding exposure (exposure ≠ ability). |
| `accessibility` (`AccessibilityPreferences`) | Reading/visual/motion/contrast/feedback needs. |
| `preferences` (`LearningPreferences`) | Brainstorm style, reading support, daily goal. |
| `confidence` (`ConfidenceLevel`) | Self-report, not ability. |
| `supportRequirements` | Declared needs (e.g. progressive hints, private feedback). |
| `defaultSupportLevel` | Learner-chosen overall support; defaults to **standard**, not from age. |
| `selectedSupportLevels` | Per-domain manual overrides (manual always wins). |
| `createdAt`, `updatedAt` | ISO strings. |

**Project formats:** Games · Stories & comics · Images & video · Music ·
Chatbots · Websites · Data projects · Social-impact inventions.

**AI-learning domains:** AI awareness · Prompt design · Output evaluation ·
Creative building · Logic & debugging · Data literacy · Responsible AI ·
Project communication.

`DomainProgress` records observable tallies per learner+domain
(`activitiesCompleted`, `independentSuccesses`, `hintsRequested`) and the
current effective support level — never a score.

---

## 2. Presentation bands

The band controls **how** content is presented. Age sets the initial band:

| Band | Default ages | Instructions | Visual guidance | Nova mascot | Mission depth |
| --- | --- | --- | --- | --- | --- |
| **Discovery** | 12–13 | Short | High | High | Single-step, concrete examples |
| **Studio** | 14–15 | Medium | Medium | Medium | Multi-step, more creative control |
| **Maker Lab** | 16–18 | Concise | Low | Minimal | Open-ended, code/data, real briefs |

Band is the **only** thing age determines. It does not set support level or
mission difficulty of *concept* — only presentation.

---

## 3. Support levels

Scaffolding, ordered most → least: **Guided → Standard → Challenge**.

- Support can differ **per learning domain**.
- The learner can **manually select** a support level (overall + per domain).
- The system can **recommend** a different level from evidence.
- **A manual selection always takes priority** over any recommendation.

The pure `personalize()` function resolves support as:
`manual choice (if any) → evidence recommendation (if it changed) → learner default`.

---

## 4. Adaptation rules (`adaptation.ts`, pure)

- One event never changes support — a **minimum of 3 relevant recent events**
  (per domain) is required (`MIN_EVIDENCE_FOR_ADAPTATION = 3`).
- Support moves **one level at a time**, never more.
- **Repeated independent success** (no hints) → reduce scaffolding by one.
- **Repeated hint use** → increase scaffolding by one.
- Accessibility settings are **not inputs** here, so they can never change
  conceptual difficulty.
- Reading support lowers text density **without** changing the learning goal.
- **Every recommendation stores a plain-language reason.**
- The learner can always **override** a recommendation (manual wins).

These are pure functions — no adaptation logic lives inside React components.

### Personalization output

`personalize({ learner, domain, evidence? })` deterministically returns:
presentation band, reading density, visual guidance level, Nova mascot
presence, support level for the domain, hint policy, mission depth,
recommended project formats, and an `explanations[]` array (one plain-language
reason per decision). Same input → same output, always.

---

## 5. Evidence events

Only **observable actions** are tracked (`LearnerEvidence`): event id, learner
id, mission id, learning domain, event type, timestamp, optional metadata.

Supported event types: original idea created before AI help · reasoning
explanation submitted · AI error detected · AI output tested · project iterated
· task completed · hint requested · step completed without a hint · approach
changed · final project explained.

Evidence is **never** used to diagnose a learner and is **never** collapsed
into a single intelligence score.

### Thinking Powers

Five evidence-based lenses (`thinkingPowers.ts`), each backed by the specific
observed events that support it:

| Thinking Power | Observed via |
| --- | --- |
| Independent Thinker | original idea created, step completed without hint |
| AI Detective | AI error detected, AI output tested |
| Idea Improver | approach changed, project iterated |
| Creative Builder | task completed |
| Clear Communicator | reasoning explained, final project explained |

Each power exposes an `observationCount` (a tally of observations) — explicitly
**not** a score and never compared between learners.

### Thinking Trail

A `ThinkingTrail` keeps the learner's and AI's contributions clearly
separated: my first idea · my decisions · Nova's contribution · what I tested ·
what I changed · why I changed it · my final explanation.

---

## 6. Creativity & cognitive safeguards

Expressed as `MissionPolicy` **data** (no mission UI yet). A mission can
enforce: original idea before AI help · learner commitment before AI output ·
comparison with AI output · learner judgment · reasoning explanation · testing
· reflection · progressive hint levels · AI-free brainstorming mode · clear
separation of learner vs AI contributions. Defaults are all **on**
(`defaultMissionPolicy()`): a mission opts out deliberately, not by omission.

---

## 7. Privacy limitations

- **No full birth date** — only an age (12–18).
- No IQ/intelligence/cognitive/ability score; test #20 fails the build if such
  a field ever appears.
- No diagnosis, no fixed learner types, no smart/weak labelling.
- Data lives **only** in the browser's `localStorage` (versioned keys
  `nova.appstate.v2` and `nova.setupdraft.v1`). No server, no network, no
  third-party analytics. Invalid/corrupt data recovers to a safe state rather
  than crashing.
- **No full birth date** is ever requested — only an age (12–18).
- The Parent Mode PIN is stored only as a salted hash (demo convenience, see
  §11), never in plain text.
- Guardian/age rules are MVP product behaviour, **not** a legal-compliance
  claim.
- Demo personas are fictional test fixtures, not real people.

---

## 8. Eight demo personas (test fixtures)

Fictional data only. **Not** permanent categories for real learners.

| # | Name | Age | Highlights |
| --- | --- | --- | --- |
| 1 | Aanya | 12 | No AI experience, visual preference, **guided** support |
| 2 | Diego | 13 | Likes games, hands-on, beginner AI |
| 3 | Mei | 14 | Likes stories, strong creative preference, low coding |
| 4 | Sam | 14 | Likes puzzles, logical preference, **standard** support |
| 5 | Leah | 15 | Reduced reading density + visual instructions; conceptual difficulty kept standard |
| 6 | Noah | 16 | Low confidence, progressive hints, private feedback |
| 7 | Priya | 17 | Advanced coding, APIs & data, **challenge** support |
| 8 | Marcus | 18 | Career/portfolio focus, real project briefs, **challenge** support |

Personas 3 & 4 (both age 14) intentionally demonstrate that same-age learners
can receive different support. Persona 5 demonstrates reading support without
lowered difficulty.

---

## 9. Streak rule

- A qualifying day contains ≥1 completed **Create mission** or **AI Adventure**.
- Multiple qualifying activities on one day = **one** streak day.
- Streak = consecutive calendar days up to today (or yesterday, so a streak
  isn't lost until a full day is missed). No streak-freeze in the MVP.
- **Timezone decision:** calendar days use the **device's local date**
  (`localDateKey` in `util.ts`), applied consistently to every comparison, so a
  "day" matches the learner's own clock rather than UTC. `calculateStreak`
  accepts an injectable `today` for deterministic testing.

---

## 10. Current MVP limitations

- No onboarding UI, mission UI, parent UI, or AI — data/logic only.
- Persistence is local-only (single device/browser); no accounts or sync.
- Runtime validation is structural/pragmatic (hand-rolled), not a full schema
  validator; it guarantees safe recovery but does not deep-validate every
  nested field.
- Recommendations are computed and stored, but nothing yet *applies* a
  recommendation automatically — that surfaces in a later chunk with learner
  override UI.
- The provider is mounted app-wide but no screen consumes it yet.

---

## 11. First-time setup (Chunk 3)

### Setup flow

1. **Landing** (`/`) shows **I'm a learner**, **I'm a parent or guardian**, and
   **Explore a demo** when no profile exists; a **profile switcher** once
   profiles exist (avatar, name, age band only — no learning evidence exposed).
2. **Learner path:** the learner enters their **age** (only the age — never a
   full birth date). Ages **12–17** are routed to parent/guardian setup first;
   **18** may continue independently.
3. **Parent/guardian setup** (`/setup/parent`): display name, a 4-digit local
   Parent Mode PIN (+ confirm), and consent. Reducer actions `CREATE_PARENT`,
   `UPDATE_PARENT`, `LINK_LEARNER_TO_PARENT`.
4. **Learner setup** (`/setup/learner`), 6 steps: About me (name, age, class,
   language, avatar) · What I like to create (≥1 format) · My interests
   (examples + up to 3 trimmed custom) · My experience (neutral exposure
   options) · What helps me learn (accessibility toggles) · Support level +
   daily goal.
5. **Calibration** (`/setup/calibration`) → **personalization preview** →
   **Start exploring Nova** creates the learner, links to the parent when
   required, selects them active, persists calibration evidence, and navigates
   to `/home`.

### Guardian rule (MVP product behaviour — NOT legal compliance)

`src/lib/data/age.ts`: ages **12–17 require a parent/guardian profile**; age
**18** may set up independently. Ages below 12 or above 18 are rejected. This
is demo product behaviour and **not** a claim of COPPA/GDPR-K/age-of-consent
compliance (which vary by jurisdiction and are out of scope).

### Independent age-18 flow

An 18-year-old skips guardian setup, lands in the **Maker Lab** band (concise,
real-world project language, minimal mascot) — never a childish interface. Age
changes presentation only, not ability or support level.

### Calibration purpose ("Tune Nova to Me")

A short, playful activity — **never** called a test/exam/assessment/ability
check, with **no score and no pass/fail**. The learner designs an AI helper for
a school/community problem: choose a problem → make an original idea → explain a
decision → optionally ask for a hint → see a **deterministic, incomplete-but-
safe** Nova suggestion (no live AI) → say what Nova missed → improve → say how
Nova should help next. It records **observable evidence only**
(`original-idea-created`, `reasoning-explained`, `hint-requested` only if used,
`ai-error-detected`, `approach-changed`, `final-project-explained`) and never
describes the learner's ability.

### PIN security limitation

The Parent Mode PIN is a **local demo convenience**, not production security.
It is stored only as a **salted PBKDF2-SHA-256 hash** (`src/lib/data/pin.ts`,
Web Crypto) — never in plain text. A 4-digit PIN has ~10k combinations and is
not resistant to a determined attacker with local storage access; it exists to
keep a learner out of Parent Mode on one device.

### Draft persistence

Incomplete setup is saved to a separate versioned key
(`nova.setupdraft.v1`) and resumes on reload. Loading never throws; corrupt or
unknown data recovers to a fresh draft. A finished profile is never lost when an
incomplete draft is reset, and **Start over** requires confirmation.

### Personalization preview

After calibration, the existing `personalize()` runs and a friendly **"Your
Nova Setup"** summary shows presentation style, support level, project types,
reading amount, visuals, hints, Nova's presence, and daily goal — with
plain-language reasons and **no internal field names**. The learner can change
support level, reading preference, visual guidance, and daily goal; a manual
choice is recorded as a per-domain selection so it **takes priority over any
recommendation**.

### AppState schema migration

Schema bumped **v1 → v2**: learners gain `avatarId` (safe local id, never a
remote URL) and parents gain optional PIN hash fields. `loadState` reads the
prior `nova.appstate.v1` key and migrates it forward, so valid Chunk 2 data is
preserved, not lost.

---

---

## 12. Personalized home & recommendations (Chunk 4)

The home and `/missions` explorer are one application and one learning engine.
**Age selects the presentation variant only** (Discovery / Studio / Maker Lab).
Interests, preferred formats, experience, evidence, and learner choices change
**what is recommended** — never age, and never an ability score.

- **Mission catalog** (`src/lib/content/missions.ts`): 6 missions, each with one
  learning objective, one mission policy (all safeguards on), and three
  presentation variants that preserve the objective and policy.
- **Recommendation engine** (`recommendMissions`, pure/deterministic): ranks by
  preferred formats (+5) and interests (+3), lowers completed missions (−6),
  selects the age-appropriate variant, picks an experience-based **entry path**
  (not ability), and explains every recommendation in plain language.
- **Diversity safeguard**: at least one preferred-format and one
  different-format pick, no three consecutive same-domain recommendations,
  completed missions down-ranked, full catalog explorable, content never hidden
  by age.
- **Daily goal**: shown from the learner's saved preference; minutes are an
  **estimate** (no timer); one completed activity is the first progress unit;
  neutral, no-guilt language.
- **Thinking Powers**: observable evidence counts only; neutral practice
  guidance when there's no evidence.
- **Tune my recommendations**: learner can change preferred formats, interests,
  default support level, and daily goal (saved via the reducer, confirmed,
  applied immediately) — accessibility settings and private evidence stay out
  of it.

Full detail: `docs/content-and-recommendations.md`.

---

## 13. Frostclaw mission personalization (Chunk 5)

The first complete mission applies the same principles inside gameplay:

- **Age → presentation only**: Discovery (larger visuals, guided copy, visible
  hints), Studio (creative framing), Maker Lab (concise brief with constraints,
  failure modes, success criteria, minimal mascot). Never childish for older
  learners; conceptual reasoning is required in every band.
- **Support level → hints**: guided/standard show hints; challenge hides
  automatic hints. Support comes from the learner's profile, **not age**.
- **Reduced reading density** permits a shorter reflection without lowering the
  objective; **reduced motion** disables the celebration animation.
- **Authorship + evidence**: original idea before AI, commitment freezes it,
  Nova is a deterministic *alternative* (never "better"), and only observable
  evidence is recorded — no score.

Full detail: `docs/frostclaw-mission.md`.

---

## 14. Prompt Quest personalization (Chunk 6)

The second mission applies the same principles to a prompting adventure:

- **Age → presentation only**: Discovery (short story, large poster canvas,
  guided prompt pieces, visible hints), Studio (creative-campaign framing,
  editable builder), Maker Lab (client brief with output format, priority,
  constraints, negative constraints, verification; minimal mascot). Every band
  keeps the verification lesson.
- **Support level → hints**: guided/standard show hints; challenge hides
  automatic hints. Support comes from the profile, **not age**.
- **Reduced reading density** allows shorter responses; **reduced motion**
  disables the celebration animation.
- **Intent-first + verify**: the creative intent is committed before any AI
  output; the AI Artist is deterministic and **tracks the details it invents**;
  the learner inspects, compares, experiments, and chooses the final poster.
  Only observable evidence is recorded — no score.

Full detail: `docs/prompt-quest.md`.

---

## 15. Parent Mode & the no-score guarantee (Chunk 7)

Parent Mode is where the model's privacy commitments become visible to an adult.
It presents the **same observable evidence** the learner sees — never a
translation into scores:

- **Observable, not evaluative**: counts and plain statements
  ("Questioned or detected an AI issue 3 times"), Thinking Power observation
  counts, and domain activity counts. Never intelligence/IQ/cognitive scores,
  percentiles, ranks, grades, comparisons, diagnoses, or "weak/gifted" labels.
- **Missing evidence = "Not observed in Nova yet."** — never a failure or a
  claim the learner cannot do something.
- **Private feedback** withholds raw reflection from the parent, with no
  bypass.
- **Parent controls** change guidance (support) and presentation
  (accessibility), never conceptual difficulty or the think-first safeguards,
  and never the evidence itself.
- **Learner transparency**: a Home panel tells the learner exactly what a linked
  parent can and cannot see.

Full detail: `docs/parent-mode.md`.

---

See `docs/product-scope.md` for the overall route map and chunk boundaries.
