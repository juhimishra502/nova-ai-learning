# Nova

AI & tech learning for **learners aged 12–18**. Nova helps learners build
original creations and understand how AI really works — thinking first, AI
second. No intelligence scores, no "smart/weak" labels: presentation adapts by
age band, while ability and support are separate axes driven by learner choice
and observable evidence.

> Status: **demo-ready MVP.** Design system + app shell (Chunk 1), data
> foundation (Chunk 2), first-time **setup** (Chunk 3), personalized **home +
> mission discovery** (Chunk 4), **Frostclaw Creature Lab** (Chunk 5),
> **Moonlight Market Prompt Quest** (Chunk 6), a complete **Parent Mode**
> (Chunk 7), release hardening — **portfolio, case studies, print view,
> privacy page, guided demo, storage resilience** (Chunk 8), and optional
> **local pilot feedback** for a supervised usability pilot (Chunk 9). Both
> missions are fully playable. The remaining catalog missions are coming-soon;
> public sharing, server auth/analytics, external analytics, and live AI are
> not built. See `docs/release-readiness.md` and `docs/pilot-plan.md`.

## Parent Mode (Chunk 7)

A calm, PIN-gated overview at `/parent`. A linked parent verifies a local
Parent Mode PIN and sees only their learner's data: streak, active days,
completed activities, creations, **observable learning moments**, Thinking
Powers (counts, never scores), domains practised, an activity timeline, and
conversation starters. Parents can adjust the learner's daily goal, support
level, and accessibility, change the PIN, export one learner's data as JSON, and
delete a learner (name + PIN + confirmation). No intelligence scores,
comparisons, sharing, server, or analytics. Full detail: `docs/parent-mode.md`.

## Pilot feedback (Chunk 9)

Optional, **local-only** feedback for a supervised usability pilot. After a
learner saves a creation, a short skippable feedback step appears with
band-appropriate copy and a "Why are we asking?" explanation (enjoyment, clarity,
"felt like mine", help amount, thinking effort, would-continue, optional
comment). Parents can add their own feedback inside Parent Mode and see
descriptive **Pilot signals** (activity counts and self-report averages — never
grades, rankings, or ability scores; "Not enough responses for a useful summary"
under three responses). A **pseudonymized pilot research export** (JSON + CSV)
excludes names, the Parent PIN, and raw creation content by default; open-ended
comments are included only via a separate consent checkbox. Feedback never
changes a learner's support level or recommendations, and nothing leaves the
browser. Full detail: `docs/pilot-plan.md`.

## Moonlight Market Prompt Quest (Chunk 6)

The second playable mission (`/adventures/prompt-quest`). A learner briefs a
**deterministic local AI Artist** to design a Moonlight Market poster: they set a
creative intent, write a first prompt, **inspect** the result (the simulator
tracks any details it had to invent), learn a **What + Context + Style +
Important details** framework, improve the prompt, compare posters, run a
one-variable experiment, and reflect. The lesson: clear prompts improve
relevance but never guarantee truth — you must verify. Age adapts presentation
(Discovery / Studio / Maker Lab); support level governs hints.
Full detail: `docs/prompt-quest.md`.

## Frostclaw Creature Lab (Chunk 5)

The first playable mission (`/create/frostclaw`). The learner forms an original
idea, commits it, builds a creature, meets a deterministic **Nova's
alternative**, compares and judges it, improves their design, tests it against
four Planet Glacia scenarios, explains their decisions, and saves the creation.
Creativity, reasoning, and learner authorship are protected throughout — Nova
is hidden until after commitment and is never labelled "better". Age adapts
presentation (Discovery / Studio / Maker Lab); support level governs hints.
Full detail: `docs/frostclaw-mission.md`.

## Personalized home & missions (Chunk 4)

One app, one learning engine. **Age changes presentation**
(Discovery 12–13 / Studio 14–15 / Maker Lab 16–18); **interests, formats,
experience, evidence, and learner choices change recommendations** — never age
as ability, no intelligence score, no live AI.

- **`/home`** reads real persisted state: greeting + band mode, daily goal +
  streak, a primary mission hero, personalized recommendations, a "Try
  something new" pick, Thinking Powers (observed counts, never scores), recent
  creations (real artifacts / empty state), a profile switcher, and a "Tune my
  recommendations" panel.
- **`/missions`** — explorer with format / interest / domain filters that
  override the automatic ranking without changing the profile.
- **Recommendation engine** (`src/lib/content/`) is pure and deterministic with
  a content-diversity safeguard (see `docs/content-and-recommendations.md`).
- **Two missions are fully playable** (Frostclaw Creature Lab, Moonlight Market
  Prompt Quest); remaining catalog missions are coming-soon and not yet
  playable.
- **Creations portfolio** (`/creations`) — every saved creation with search
  (once there are several), type filters, sort, and a ten-section **case study**
  detail view (`/creations/[id]`) plus a print-friendly view
  (`/creations/[id]/print`).
- **Guided demo** — the landing page "Explore a demo" path seeds fictional
  learners and creations so the app can be shown without setup; clearly labelled
  and resettable/leavable from Parent Mode.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
```

```bash
npm test               # unit + component tests (Vitest)
npm run test:watch     # watch mode
npm run test:coverage  # coverage
npm run lint           # ESLint
npx tsc --noEmit       # type check
npm run build -- --webpack   # production build (Webpack)
```

```bash
npm run test:e2e:install   # one-time: fetch the Chromium binary
npm run test:e2e           # Playwright e2e + axe accessibility scans (builds + serves)
npm run test:e2e:headed    # same, with a visible browser
```

> The e2e suite builds the app and serves it locally, then runs journey tests
> (landing → guided demo → home → portfolio → case study → print, a Frostclaw
> "idea before help" check, and a PIN-gated Parent Mode) plus axe scans on the
> main routes that fail on any serious/critical violation. Run it separately
> from `npm test`, not in parallel.

## Data mode (local vs. cloud)

Nova selects a persistence mode from `NEXT_PUBLIC_NOVA_DATA_MODE`:

- **`local`** (default) — everything lives in the browser (`localStorage`). No
  accounts, no Supabase, no network. This is the demo-ready MVP and needs **no
  environment setup**.
- **`supabase`** — cloud account mode (guardian / adult-learner accounts). **Not
  implemented in this build.** Selecting it fails loudly with a clear
  configuration error rather than silently falling back to local.

Copy `.env.example` to `.env.local` for any configuration (never commit
`.env.local`). Server-only secrets such as `NOVA_PARENT_GATE_SECRET` are never
exposed to the browser, and no service-role key is required for normal use.

> **Chunk 11 status:** only the environment-independent data-foundation
> groundwork is in place — the data-mode config and a typed persistence-adapter
> boundary (`src/lib/persistence/`, `src/lib/config/dataMode.ts`). The Supabase
> stack (accounts, consent records, migrations, RLS, import/export/deletion) is
> **deferred** because a local Supabase instance requires Docker, which is
> unavailable in the current environment. See `docs/chunk-11-groundwork.md` and
> `docs/legal-review-required.md`. Nova makes **no legal-compliance claim**.

## Tech

- **Next.js 16** (App Router), **React 19**, **TypeScript** (strict)
- **Tailwind CSS v4** with a CSS-first design-token layer
- **Self-hosted fonts** (Fredoka + Nunito via `next/font/local`) — **no
  build-time Google Fonts network dependency**
- **Vitest** + **React Testing Library** (jsdom for component tests)
- State: React Context + typed reducer; persistence in `localStorage`

## Setup flow (Chunk 3)

- **Landing** (`/`): choose **I'm a learner**, **I'm a parent or guardian**, or
  **Explore a demo**. Once profiles exist it becomes a **profile switcher**
  (shows avatar, name, age band only — never private learning evidence).
- **Age gate:** learners enter their **age only** (never a birth date). Ages
  **12–17 require a parent/guardian**; **18** may set up independently.
- **Parent/guardian setup** (`/setup/parent`): display name + a local
  Parent Mode **PIN** + consent. Collects nothing else (no payment, address,
  phone, birth date, or ID).
- **Learner setup** (`/setup/learner`): 6 steps — about me, what I like to
  create, interests, experience, what helps me learn, support level + daily
  goal. Progress, back/continue, validation, focus-managed error summaries,
  keyboard + screen-reader support, 44px touch targets.
- **Calibration** (`/setup/calibration`): "**Tune Nova to Me**" — a short,
  playful activity (no score, no pass/fail) followed by a friendly
  personalization preview and **Start exploring Nova**.
- `/setup/child` redirects to `/setup/learner` (renamed; old links still work).

### Guardian rule

MVP **product** behaviour, **not** a legal-compliance claim: 12–17 require a
parent/guardian; 18 is independent; under 12 / over 18 are rejected.

### Independent age-18 flow

An 18-year-old skips guardian setup and lands in the **Maker Lab** band
(concise, real-world project language, minimal mascot) — never a childish UI.

### Calibration purpose

Never a test/exam/assessment/ability check. It records **observable evidence
only** (e.g. original idea created, reasoning explained, hint requested *only*
when used, AI error detected, approach changed, final project explained) and
**produces no score**. Nova's suggestion is a fixed, incomplete-but-safe string
— **no live AI**.

### PIN security limitation

The Parent Mode PIN is a **local demo convenience, not production security**.
It is stored only as a **salted PBKDF2-SHA-256 hash** (Web Crypto) — never in
plain text. A 4-digit PIN is not resistant to a determined local attacker; it
keeps a learner out of Parent Mode on one device.

### Draft persistence

Incomplete setup is saved (`nova.setupdraft.v1`) and **resumes on reload**.
Loading never throws; corrupt data recovers to a fresh draft. A finished profile
is never lost by resetting an incomplete draft, and **Start over** requires
confirmation.

### Personalization preview

After calibration, `personalize()` runs and a friendly **"Your Nova Setup"**
summary shows presentation style, support level, project types, reading amount,
visuals, hints, and daily goal — with plain-language reasons and no internal
field names. Learner overrides (support, reading, visuals, goal) **take
priority over recommendations**.

## Manual test results

Verified headless (Chrome) at **320 / 768 / 1440 px**:

- **Flow 1** (learner age 14): landing → *I'm a learner* → age 14 → guardian
  required → parent + PIN → 6-step learner setup (Stories & comics; Space + Art;
  reduced reading density; Standard support) → calibration → preview → `/home`.
  Reload keeps the active learner; landing then shows the profile switcher.
- **Flow 2** (independent age 18): straight to learner setup (no guardian),
  Maker Lab presentation, not childish.
- **No horizontal overflow**, **no console errors**, **no hydration warnings**,
  visible keyboard focus, clear validation, and **no duplicate profiles**.

## Known privacy & legal limitations

- **No full birth date** is collected — only an age (12–18).
- **No intelligence/IQ/cognitive score** exists anywhere in the model.
- Data is **local-only** (this browser); no accounts, sync, server, or
  analytics.
- The PIN is a demo convenience, **not** production security.
- Guardian/age rules are product behaviour, **not** legal compliance (COPPA,
  GDPR-K, and age-of-consent vary by jurisdiction and are out of scope).

## Documentation

- `docs/product-scope.md` — scope, route map, chunk boundaries, tech choices.
- `docs/personalization-model.md` — learner model, bands, support, adaptation,
  evidence, safeguards, setup flow, and privacy limits.
- `docs/content-and-recommendations.md` — mission catalog, presentation
  variants, recommendation rules, diversity safeguard, and visual adaptation.
- `docs/frostclaw-mission.md` — mission stages, authorship safeguards, the
  deterministic Nova + environment simulators, hint rules, evidence, artifact
  structure, persistence/migration, and manual test results.
- `docs/prompt-quest.md` — Prompt Quest stages, the framework, intent-first
  safeguard, deterministic analyzer + poster simulator, assumption tracking, the
  controlled experiment, evidence, artifact structure, migration, and results.
- `docs/parent-mode.md` — parent access + local session, PIN/cooldown limits,
  learner isolation, dashboard metrics, evidence-language rules, private
  feedback, parent controls, export/deletion, and production-security gaps.
