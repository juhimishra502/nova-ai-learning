# Pilot plan

Nova's Chunk 9 adds an **optional, local-only** feedback layer to support a
small, **supervised usability pilot**. This document describes what the pilot
measures, how the data is stored and exported, and the hard boundaries that keep
it safe and honest.

## Goal

Learn whether Nova's "think-first, AI-second" approach works in practice:
- Do learners find the missions enjoyable and the instructions clear?
- Do learners feel the creation is **theirs** (ownership), not the AI's?
- Is the amount of AI help and the amount of thinking about right?
- Do parents understand Nova's purpose and find the learning evidence useful?

These are **descriptive** questions answered by self-report. The pilot produces
no scores, grades, rankings, or judgments about any learner.

## What is collected

All feedback is **optional** and **skippable**, and is stored only in the
browser's `localStorage` alongside the rest of Nova's state (schema v5, key
`nova.appstate.v5`, array `pilotFeedback`).

### Learner feedback (after a creation is saved)

Shown once a creation exists — the creation is saved first, and skipping never
removes it. Band-appropriate copy (Discovery / Studio / Maker Lab) and a
"Why are we asking?" explanation.

| Field | Values |
| --- | --- |
| Enjoyment | 1–5 |
| Instructions were clear | 1–5 |
| Felt like MY creation | 1–5 |
| Nova's help was… | too little / about right / too much |
| The thinking was… | too light / about right / too much |
| Want to try another mission? | yes / maybe / no |
| Comment (optional) | ≤ 500 chars, plain text |

One record per creation (`lf_<creationId>`); re-submitting updates it.

### Parent feedback (inside Parent Mode)

| Field | Values |
| --- | --- |
| Nova's purpose was clear | 1–5 |
| Learning evidence was useful | 1–5 |
| Learner retained ownership | 1–5 |
| Would let the learner use Nova again | yes / maybe / no |
| Main concern | none / privacy / too-much-ai / too-difficult / too-easy / screen-time / other |
| Comment (optional) | ≤ 500 chars, plain text |

One record per learner (`pf_<learnerId>`); replaceable and deletable, with the
submission date shown.

## Pilot signals (Parent Mode)

A descriptive summary for one learner: missions started/completed, creations
saved/revised, and — **only when there are three or more feedback responses** —
average enjoyment, average ownership, percent who found help "about right", and
percent who would continue. With fewer than three responses Nova shows:

> Not enough responses for a useful summary.

Signals are explicitly labelled as **activity signals, not grades or ability
measures**, and never compare learners.

## Pseudonymized research export

Parents can export the pilot data for a supervised study as **JSON and CSV**
(`buildPilotExport` / `toPilotCsv`). By default the export:

- **Excludes** display names, guardian names, the Parent PIN, and raw
  prompt/reflection/creation content.
- Uses a **positional anonymous id** (`L1`, `L2`, …) that does not encode the
  real learner id or name.
- **Excludes** open-ended comments unless a **separate consent checkbox** is
  ticked, which appends `learnerComment` / `parentComment` columns.
- Carries a note stating it is descriptive self-report, **not** a cognitive,
  intelligence, or ability assessment.

The Parent PIN is **never** exported under any option. Nothing is transmitted;
the export is a local file download the parent initiates.

## Hard boundaries

- **Local only.** No backend, no network calls, no external analytics.
- **No scores about people.** Feedback is never converted into an ability,
  intelligence, cognitive, or personality score, a hidden learner rating, or an
  automatic psychological profile.
- **No automatic changes.** Feedback never alters a learner's support level,
  recommendations, or presentation band.
- **No labels.** Nova never calls a learner smart, weak, advanced, slow, gifted,
  or behind.
- **Consent-gated comments.** Free-text comments are excluded from exports by
  default and included only on explicit opt-in.
- **Deletable.** Deleting a learner removes all of their pilot feedback; parent
  feedback is individually deletable.

## Running the pilot (suggested)

1. A supervising adult sets up one or more learner profiles (or seeds the guided
   demo for a walkthrough).
2. The learner completes a mission and optionally leaves feedback.
3. The parent reviews Pilot signals and optionally adds parent feedback.
4. After several sessions, the parent exports the pseudonymized JSON/CSV and
   shares it with the pilot organiser — deciding separately whether to include
   comments.

Because everything is local, each device holds only its own family's data, and
there is no central collection.
