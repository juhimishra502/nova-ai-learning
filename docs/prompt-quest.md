# Moonlight Market Prompt Quest (Chunk 6)

The second complete Nova mission, at `/adventures/prompt-quest`. A learner briefs
a **deterministic local AI Artist** to design a poster for the Moonlight Market,
learns a prompting framework, and — crucially — learns to **inspect and verify**
what an AI produces. **No live AI.**

Mission logic lives in `src/lib/mission/prompt-quest/` (pure); the UI is
`src/components/missions/prompt-quest/` + the route page.

## Learning objective

- AI needs clear instructions; clear prompts improve relevance.
- Clear prompts **do not guarantee truth** — AI can invent unsupported details.
- The learner must **inspect and verify** outputs.
- The learner controls the creative intent; **AI is a tool, not the author.**

## Mission stages

Learner-facing stage → learning step:

| Stage | Step |
| --- | --- |
| Welcome | — |
| Imagine | Form an intent (+ commit) |
| First Prompt | Give instructions |
| First Result | Observe |
| Inspect | Detect missing / invented details |
| Learn | Learn a framework |
| Improve | Iterate |
| Compare | Compare |
| Experiment | Test one variable |
| Reflect | Explain |
| Complete | Create |

Progress is shown; required stages can't be skipped; every meaningful step is
saved to `MissionSession.promptQuest`. Back / Continue / Exit / Resume / Start
Over supported (Start Over confirms).

## Prompt framework

**What + Context + Style + Important details.** Maker Lab additionally offers
output format, priority order, constraints, negative constraints, and
verification instructions. Discovery learners are never required to use the
advanced fields — but the verification lesson is preserved for every band.

## Intent-first safeguard

The learner's creative intent (theme, audience, attractions, mood, colours,
format, required event name/location/time, an important instruction, and **one
required original idea**) is collected and **committed as a frozen snapshot**
before any AI output. `original-idea-created` evidence records once. Later prompt
edits never overwrite the committed intent or the committed first prompt.

## Deterministic analyzer

`analyzer.ts` compares a prompt to the committed intent and returns: included
details, missing details, unclear instructions, possible assumptions, and
questions to answer. It **never** returns a score, rating, percentage,
comparison, or pass/fail. Rules (documented in `detect.ts`): free-text facts
(event name, location, time, important instruction) count as present only when
the prompt contains that exact text; structured choices count when the prompt
contains a meaningful word from their label. Same input → same result.

## Deterministic poster simulator + assumption tracking

`simulator.ts` builds a `PosterResult` using **only** details detected in the
prompt. When an important detail is missing it inserts a **clearly trackable
assumption** (e.g. a missing time → "9:00 PM", a missing location → "the Central
Dome") and records the field in `assumptions` — never hidden from state.
Supplied facts are taken verbatim and listed in `fromPrompt`. Nothing harmful or
frightening; no external service; deterministic.

`MoonlightPosterPreview` renders the result as local SVG (gradients, shapes, safe
learner text), responding to theme, audience, attractions, mood, colours, event
name, location, time, format, and prompt completeness. No remote images, no
randomness, no `dangerouslySetInnerHTML`.

## Controlled experiment

The learner changes **one** variable (audience, style, colour, format, priority,
or important detail), **predicts** the effect (required), then runs it.
`experiment.ts` changes exactly that field and leaves all others identical, so
cause and effect are visible. It is framed as **this simulator's** behaviour, not
a universal fact about all AI.

## Hint rules

Three progressive hints (ask what info is needed → point to a framework category
→ show a small fragment; never the finished prompt). Guided/Standard show hints;
**Challenge shows no automatic hints**. `hint-requested` records only when a hint
is opened, once per level.

## Evidence events

`original-idea-created` (intent commit) · `hint-requested` (on open) ·
`ai-error-detected`, `ai-output-tested`, `reasoning-explained` (inspect) ·
`project-iterated` + `approach-changed` when the detected-detail set changes
(improve) · `reasoning-explained`, `project-iterated`, `ai-output-tested`
(compare) · `reasoning-explained` (experiment) · `final-project-explained`,
`task-completed`, and `step-completed-without-hint` when no hints were used
(reflect). No score is ever produced.

## Artifact structure & Thinking Trail

`CreationArtifact.promptQuest` (typed `PromptQuestArtifactData`) stores the
intent, both prompts, both posters (+ assumptions), the inspection, comparison,
experiment, reflection, final explanation, and the **learner-chosen** final
poster (never auto-selected). Contributions are kept separate (learner vs Nova
framework vs simulator output vs learner changes). The seven-part Thinking Trail
is stored on the session and rebuilt for the detail page. Duplicate protection:
stable artifact id `artifact_<sessionId>`, completion deduped by session, and a
ref-guarded completion click.

## Presentation differences

Age selects the band (not ability, not support):

- **Discovery (12–13):** short story, large poster canvas, guided prompt pieces,
  visible Nova guidance, progressive hints. Verification still required.
- **Studio (14–15):** creative-campaign framing, editable prompt builder,
  moderate Nova presence.
- **Maker Lab (16–18):** concise client brief, framework + output format,
  priority, constraints, negative constraints, verification; minimal mascot;
  portfolio-oriented summary.

Support level (from the learner's profile, **not age**) governs hints. Reduced
reading density permits shorter responses; reduced motion disables the
celebration animation.

## Schema migration

Sessions gain optional typed `promptQuest`; artifacts gain optional
`promptQuest` render data. AppState schema bumped **v3 → v4** (additive);
`loadState` migrates prior `v3`/`v2`/`v1` data forward, so **Frostclaw sessions
and artifacts are preserved** unchanged.

## Route & profile safety

Only the **active learner's** own sessions/artifacts are read or shown — another
learner's prompts or posters are never displayed. Handled: no/missing active
learner, invalid or corrupt state (safe recovery), reload at any stage, profile
switch mid-mission, duplicate completion clicks, duplicate artifact saves, Start
Over (confirmed), and completed-session revisit.

## Current limitations

- The remaining catalog missions stay coming-soon.
- No live AI, no public sharing, no Parent Mode analytics.
- The poster preview is representative, not a full illustration system.
- Detection is substring-based (deliberately simple and explainable), so unusual
  phrasings may under- or over-detect a fact.

## Manual test results

Verified headless (Chrome) at 320 / 768 / 1440:

- **Profile A (12, Discovery, guided):** full 11-stage run; deliberately omitted
  facts became tracked assumptions (Location/Time); reload restored the stage;
  completion created **exactly one** artifact + **one** activity; evidence
  recorded; Home + My Creations + creation detail (both prompts, assumptions,
  experiment, Thinking Trail) all updated.
- **Profile B (15, Studio, standard):** hints shown; Maker fields hidden.
- **Profile C (17, Maker Lab, challenge):** no automatic hints; negative
  constraints + maker fields shown.
- No horizontal overflow, no console errors, no hydration warnings; no duplicate
  evidence/activities/artifacts; no cross-profile data exposure.
