# Frostclaw Creature Lab (Chunk 5)

The first complete Nova learning mission. The learner designs a creature that
survives on the frozen planet Glacia — forming their own idea first, comparing
it with a deterministic "Nova's alternative", judging it, improving their
design, testing it, and explaining their decisions. **No live AI.**

Mission logic lives in `src/lib/mission/frostclaw/` (pure, framework-free); the
UI is `src/components/missions/frostclaw/` + the route `/create/frostclaw`.

## Mission stages

Child-facing stage → learning-sequence step:

| Stage | Learning step | What happens |
| --- | --- | --- |
| Welcome | — | Introduce Planet Glacia + the challenge (band-adapted). |
| Imagine | **Think** | Learner creates an original idea (structured choices + a required free-text survival explanation). Nova is hidden. |
| Build (commit) | **Commit** | On leaving Imagine the idea is committed & frozen; the visual builder refines the current design. |
| Battle | **Compare & Judge** | My first idea / my current design / Nova's alternative shown side by side; learner answers judgment questions. |
| Improve | **Iterate** | Learner revises (or keeps, with a reason); changes tracked separately from the committed idea. |
| Test | **Test** | Deterministic survival simulator runs 4 scenarios. |
| Create | **Make** | Final creature + title; artifact assembled. |
| Reflect | **Explain** | Required final explanation (shorter allowed under reduced reading). |
| Complete | — | Celebration + Thinking Powers + streak + links. |

Progress is shown; required stages can't be skipped; every meaningful action is
saved to `MissionSession.frostclaw`, so a reload restores the current stage.
Back / Continue / Exit / Start Over are supported (Start Over confirms first).

## Learner-authorship safeguards

Every mission enforces the Chunk-2 creativity policy (all safeguards on). In
Frostclaw specifically:

- **Idea before AI**: Nova's alternative is only generated *after* commitment;
  it is never shown during Imagine.
- **Commitment freezes the first idea**: `committedIdea` (and `originalIdea`)
  are snapshots; later Build/Improve edits change `currentCreature` only.
- **Comparison + judgment required**: Battle needs a strength, a risk, a kept
  decision, and a written "why".
- **Improvement ≠ copying Nova**: keeping your design with a reason is valid;
  `approach-changed` evidence is recorded only when the approach actually
  changed.
- **Contributions kept separate** on the artifact (`learnerContribution` vs
  `aiContribution`).

## Deterministic Nova simulator

`nova.ts` builds "Nova's alternative" from the committed idea by rotating body
form, energy source, and features to a **meaningfully different** strategy,
then derives strengths and vulnerabilities from the environment simulator (at
least one of each, guaranteed). It is pure — same committed input → identical
output — never calls an external model, and is always labelled **"Nova's
alternative"**, never "better"/"superior".

## Environment simulator

`simulator.ts` runs four scenarios — Whiteout Wind, Deep-Freeze Night, Food
Shortage, Frozen Terrain — evaluating the creature's features, energy source,
and body form. Each returns a **qualitative fit** (Strong fit / Needs attention
/ Interesting trade-off), helpful features, possible vulnerabilities, and
questions to consider. No numeric score, no pass/fail, no single "perfect
creature"; multiple designs succeed differently.

## Hint rules

Three progressive hints in Build: (1) a guiding question, (2) an environmental
constraint, (3) a small example that never completes the design.

- **Challenge** support: no hints are shown automatically (the hint panel is
  hidden).
- **Guided / Standard**: hints are available/visible.
- `hint-requested` evidence records **only when a hint is opened**, once per
  level — never merely because a hint button rendered.

Hint visibility follows the learner's **support level**, not their age.

## Evidence events

Recorded (observable actions only, never a score):

- `original-idea-created` — on commitment (exactly once, guarded).
- `hint-requested` — on opening a hint (once per level).
- `ai-error-detected`, `reasoning-explained` — on submitting the Battle judgment.
- `project-iterated`, `reasoning-explained` — on Improve; `approach-changed`
  only when the approach changed.
- `ai-output-tested` — on completing the environment test.
- `final-project-explained`, `task-completed` — on completion;
  `step-completed-without-hint` when no hints were used.

## Artifact structure & Thinking Trail

`CreationArtifact.frostclaw` (typed `FrostclawArtifactData`) stores the final
creature config, first idea, Nova alternative, judgment, improvements, test
results, reflection, and final explanation — enough to re-render the creation
deterministically via `FrostclawPreview` (local SVG, no remote images, no
randomness). The seven-part **Thinking Trail** (my first idea · my decisions ·
Nova's contribution · what I tested · what I changed · why · final explanation)
is stored on the session and rebuilt for the detail page.

Duplicate protection: the artifact id is `artifact_<sessionId>` (reducer dedups
by id/session), completion dedups by session, and the completion click is
guarded by a ref.

## Personalization differences

Age selects the presentation band (not ability, not support):

- **Discovery (12–13)**: larger preview, guided copy, visible Nova coaching,
  hints prominent; playful, not babyish.
- **Studio (14–15)**: creative-challenge framing, moderate hints.
- **Maker Lab (16–18)**: concise brief, design-brief with constraints,
  resource trade-off, and success criteria; minimal mascot. Never childish.

Support level (guided/standard/challenge) comes from the learner's profile and
governs hint availability. Reduced reading density permits a shorter reflection
without lowering the learning objective. Reduced motion disables the completion
animation.

## Persistence & migration

Mission progress is the typed `MissionSession.frostclaw`; the finished creation
adds `CreationArtifact.frostclaw`. AppState schema bumped **v2 → v3** (both
additive/optional); `loadState` migrates prior `v2`/`v1` data forward, so no
valid Chunk 2–4 data is lost. New reducer action: `UPDATE_MISSION_SESSION`.

## Route & profile safety

Only the **active learner's** own sessions/artifacts are ever read or shown; a
session belonging to another learner is never rendered. Handled: no active
learner, missing learner, invalid/corrupt mission data (safe recovery), reload
mid-stage, profile switch mid-mission, duplicate completion clicks, duplicate
artifact saves, Start Over (confirmed), and completed-session revisit
(celebration + Start again).

## Current limitations

- The other five catalog missions remain **coming-soon** (not playable).
- No live AI, no public sharing, no Parent Mode analytics (out of scope).
- The creature preview is representative, not a full illustration system.
- "Daily goal" minutes remain an estimate (no timer).

## Manual test results

Verified headless (Chrome) at 320 / 768 / 1440:

- **Profile A (12, Discovery, guided)**: full mission Welcome→Complete; original
  idea required; Nova hidden until after commit; progressive hints shown; reload
  during Build restored the stage; 4 scenarios with qualitative fit (no
  pass/fail); completion created **exactly one** artifact and **one** activity;
  evidence recorded; Home showed the creation and cleared Continue-a-Project;
  My Creations + creation detail (Thinking Trail) rendered.
- **Profile B (15, Studio, reduced reading, standard)**: hints shown; studio
  framing; shorter text; objective unchanged.
- **Profile C (17, Maker Lab, challenge)**: no automatic hints; Design brief +
  Success criteria + constraints; mature presentation.
- No horizontal overflow, no console errors, no hydration warnings; no
  duplicate evidence/activities/artifacts; no cross-profile data exposure.
