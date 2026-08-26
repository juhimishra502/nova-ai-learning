# Nova — Product Scope

## Product summary

Nova is an AI & tech learning app for kids. Children learn how AI works by
**making things**: they build an original idea first, the AI responds only
after the child has committed, and the child evaluates and improves the
result. The product makes invisible thinking habits (independent thinking,
questioning AI, iterating) visible to both children and their parents.

Two audiences share one app:

- **Child experience** — Create missions, AI Adventures, a portfolio of
  creations, and a progress system based on observable thinking behaviours.
- **Parent mode** — a calm overview of what the child is making and the
  behaviours they are practising (evidence, not intelligence scores).

_Source: the Nova product/visual reference (design canvas). Treated as
reference only._

## Audience note

Nova targets learners **aged 12–18** and uses the term **"learner"** in the
interface (not "kid"/"child"). The data model never labels a learner as
smart/weak or a fixed type, and stores no intelligence score. Presentation
adapts by age band, but ability and support are separate axes.

## MVP boundary

**Chunk 1 delivered the application shell:**

- Custom Nova design system (tokens + reusable components)
- App shell with responsive mobile + desktop navigation
- All routes present and rendering as styled placeholders
- Loading UI, error UI (route + global), and a not-found page
- Accessibility baseline: skip link, visible keyboard focus, reduced-motion
  support, mobile-first responsive layouts

**Chunk 2 delivers the data foundation (no UI/onboarding/missions):**

- Typed data model for learners, evidence, progress, missions, creations,
  Thinking Trail, and app state (`src/lib/data/`)
- Pure, deterministic personalization function (bands, support, reading,
  hints, depth, formats — each decision explained)
- Safe evidence-based adaptation rules (pure functions)
- Creativity/cognitive safeguards as mission-policy data
- Thinking Powers computed from observable evidence (no scores)
- React Context + typed reducer app state, hydration-safe
- Versioned localStorage persistence with validation, migration, recovery,
  and duplicate protection
- Streak rule (local-calendar days)
- Eight demo personas (test fixtures)
- Vitest with 20 required tests (+ supporting tests)
- See `docs/personalization-model.md` for the full model.

**Chunk 3 delivers the first-time setup experience:**

- Landing entry (learner / parent-or-guardian / demo) + profile switcher
- Age gate (12–18) with the guardian rule (12–17 need a parent/guardian;
  18 may set up independently) — MVP product behaviour, not legal compliance
- Parent/guardian setup with a salted-hash local PIN (demo convenience)
- Multi-step learner setup (about me, create, interests, experience, learning
  supports, support level + daily goal) with progress, back/continue,
  validation, focus-managed error summary, keyboard + screen-reader support,
  and draft persistence (resume on reload)
- "Tune Nova to Me" playful calibration (no score, no pass/fail) recording
  observable evidence only
- Personalization preview ("Your Nova Setup") with learner overrides
- Local fonts (no Google Fonts build-time network dependency)
- 31 new tests (57 total)

**Chunk 4 delivers the personalized home + mission discovery:**

- Typed mission catalog (6 missions × 3 presentation variants) — content kept
  out of React (`src/lib/content/`)
- Pure deterministic recommendation engine with a content-diversity safeguard
- Rebuilt `/home` reading real persisted state (greeting, daily goal, streak,
  primary mission hero, recommendations, "try something new", Thinking Powers,
  recent creations, profile switcher, "Tune my recommendations")
- New `/missions` explorer with format/interest/domain filters
- Band-differentiated local mission artwork (SVG/CSS, no remote images)
- 36 new tests (93 total)
- See `docs/content-and-recommendations.md`.

**Chunk 5 delivers the first complete mission — Frostclaw Creature Lab:**

- Full 9-stage mission (Welcome → Complete) at `/create/frostclaw`
- Typed mission model on `MissionSession.frostclaw` + `CreationArtifact.frostclaw`
- Deterministic local "Nova's alternative" and environment simulators (no AI)
- Progressive, support-gated hints; observable evidence at each step
- `FrostclawPreview` (local SVG) + `/creations` and `/creations/[id]` render
  saved creations with the Thinking Trail
- AppState schema v2 → v3 (additive) with migration
- ~70 new tests (154 total); see `docs/frostclaw-mission.md`

**Chunk 6 delivers the second complete mission — Moonlight Market Prompt Quest:**

- Full 11-stage adventure at `/adventures/prompt-quest`
- Typed model on `MissionSession.promptQuest` + `CreationArtifact.promptQuest`
- Deterministic local prompt analyzer + AI Artist poster simulator (no AI) with
  clearly tracked assumptions
- `MoonlightPosterPreview` (local SVG) + `/creations` + `/creations/[id]` render
  saved posters with the Thinking Trail
- Controlled one-variable experiment; support-gated progressive hints
- AppState schema v3 → v4 (additive) with migration (Frostclaw data preserved)
- ~51 new tests (205 total); see `docs/prompt-quest.md`

**Chunk 7 delivers a complete Parent Mode:**

- PIN-gated `/parent` with a local sessionStorage session (10-min auto-lock,
  failed-attempt cooldown, manual lock)
- Strict learner isolation (both-way linked only; independent 18s excluded)
- Pure `buildParentDashboard` selector: streak, active days, activities,
  creations, learning moments, Thinking Powers, domains, timeline, conversation
  starters — no scores/ranks/comparisons
- Parent controls (daily goal, support, accessibility), Change PIN, JSON export
  (one learner, no PIN data), atomic `DELETE_LEARNER`, and a learner
  transparency panel on Home
- ~40 new tests (245 total); see `docs/parent-mode.md`

**Explicitly out of scope so far** (deferred to later chunks):

- The remaining coming-soon catalog missions
- Public sharing of creations
- Server authentication / external analytics
- Any live AI integration

## Route map

| Route                        | Purpose                                   | Shell      | Status           |
| ---------------------------- | ----------------------------------------- | ---------- | ---------------- |
| `/`                          | Landing: entry choices / profile switcher | Yes        | Built (Chunk 3)  |
| `/setup/parent`              | Parent/guardian setup + PIN               | No (bare)  | Built (Chunk 3)  |
| `/setup/learner`             | Multi-step learner setup                  | No (bare)  | Built (Chunk 3)  |
| `/setup/calibration`         | "Tune Nova to Me" + personalization preview | No (bare) | Built (Chunk 3) |
| `/setup/child`               | Compatibility redirect → `/setup/learner` | —          | Redirect         |
| `/home`                      | Personalized learner home / mission hub   | Yes        | Built (Chunk 4)  |
| `/missions`                  | Mission explorer with filters             | Yes        | Built (Chunk 4)  |
| `/create/frostclaw`          | Frostclaw Creature Lab (full mission)     | Yes        | Built (Chunk 5)  |
| `/creations`                 | Portfolio of creations                    | Yes        | Built (Chunk 5)  |
| `/creations/[id]`            | Single creation detail (Thinking Trail)   | Yes        | Built (Chunk 5)  |
| `/adventures/prompt-quest`   | Moonlight Market Prompt Quest (full)      | Yes        | Built (Chunk 6)  |
| `/parent`                    | Parent Mode (PIN-gated dashboard)         | Yes        | Built (Chunk 7)  |

An "Explore" nav item points at `/missions`; Parent Mode is desktop-sidebar +
Home entry only (kept out of the compact mobile tab bar).

App navigation is driven by a single config (`src/lib/nav.ts`). `/setup/*`
routes opt out of the shell chrome so setup owns the full screen. `/setup/child`
was renamed to `/setup/learner` (Nova uses "learner"); a `next.config`
redirect (307) plus a fallback page keep old links working.

## Deferred features

Captured from the reference for later chunks, roughly in priority order:

- **Onboarding**: role selection, parent account, child profile (age,
  interests, creation preferences, daily goal).
- **Create missions**: Imagine → Build → Battle → Improve → Create loop;
  capture of "My Idea / Nova's AI Idea / My Changes".
- **AI Adventures**: Prompt Quest and the prompting framework.
- **Thinking Powers**: behaviour-based progress (Independent Thinker, AI
  Detective, Idea Improver, Creative Builder, Clear Communicator).
- **My Creations**: persisted portfolio with Thinking Trail.
- **Parent mode**: streak, learning time, observable behaviours, controls.
- **Later**: Explore with Nova, Nova Lab, Nova Crew, Worlds, Weekly Showcase.

## Technical choices

- **Framework**: Next.js 16 (App Router) — file-based routing, server
  components by default, built-in loading/error/not-found conventions.
- **Language**: TypeScript (strict).
- **Styling**: Tailwind CSS v4 with a CSS-first `@theme` token layer. Design
  tokens (colours, typography, spacing, radius, shadows, motion) live in
  `src/app/globals.css` and generate utilities.
- **Fonts**: Fredoka (display) + Nunito (body), **self-hosted** via
  `next/font/local` from bundled woff2 files in `src/app/fonts/` — same
  rounded, friendly look with **no build-time Google Fonts network
  dependency** (build passes offline / with `--webpack`).
- **Components**: hand-built primitives (`src/components/ui`) and layout
  (`src/components/layout`); no third-party component library, so the app
  never shows a library's default appearance.
- **Imports**: `@/*` alias to `src/`.
- **Tooling**: ESLint (Next config), npm.
- **Data layer** (Chunk 2): framework-agnostic pure logic in `src/lib/data/`,
  a client React Context + typed reducer (`AppStateProvider.tsx`), and
  versioned localStorage persistence. Storage uses dependency injection so it
  is unit-testable without a DOM.
- **Testing**: Vitest (`test`, `test:watch`, `test:coverage`) plus React
  Testing Library + jsdom for component tests (Chunk 3). Tests live in
  `tests/` (excluded from the Next build's tsconfig); component tests opt into
  jsdom via a `// @vitest-environment jsdom` docblock.
- **Setup UI** (Chunk 3): `src/components/setup/` (SetupDraftProvider,
  SetupContainer, form controls) + `src/app/setup/*`. Setup draft persistence
  and the data helpers (age rules, PIN, calibration) live in `src/lib/data/`.

### Design system tokens

Reusable tokens are defined once in `globals.css` under `@theme`:

- **Colour** — space navy scale, cyan/purple accents, semantic ink/surface/
  border/status roles, focus colour.
- **Typography** — display/body font vars + a fluid type scale
  (`text-display`, `text-h1…h3`, `text-lg/base/sm`).
- **Spacing** — Tailwind scale plus semantic `gutter`, `section`, `touch`
  (44px minimum touch target).
- **Radius** — `field`, `card`, `card-lg`, `pill`.
- **Shadows** — `card`, `raised`, cyan/purple glow.
- **Motion** — easing curves + durations; all decorative motion is disabled
  under `prefers-reduced-motion`.

### Reusable components

`Button` / `ButtonLink`, `Card` (+ `CardHeader`), `TextField`, `SelectField`,
`ProgressBar`, `Badge`, `Modal`, `PageContainer` (+ `PageHeader`), `NavItem`,
plus shell pieces (`AppShell`, `DesktopNav`, `MobileNav`, `NovaWordmark`,
`RoutePlaceholder`).

### Data layer (Chunk 2)

`src/lib/data/`:

- `constants.ts` — closed value sets + labels (formats, domains, bands,
  support levels, evidence types, thinking powers).
- `types.ts` — all model interfaces (`LearnerProfile`, `ParentProfile`,
  `LearningPreferences`, `AccessibilityPreferences`, `ExperienceProfile`,
  `LearnerEvidence`, `DomainProgress`, `PersonalizationDecision`,
  `MissionDefinition`, `MissionSession`, `CompletedActivity`,
  `CreationArtifact`, `ThinkingTrail`, `ThinkingPower`, `AppState`).
- `personalize.ts` — the pure personalization function.
- `bands.ts` / `support.ts` — age→band and support-level helpers.
- `adaptation.ts` — safe evidence-based adaptation rules.
- `thinkingPowers.ts` — Thinking Powers from evidence.
- `streak.ts` — streak rule (local calendar days).
- `schema.ts` / `storage.ts` — versioned persistence, validation, migration.
- `reducer.ts` / `factories.ts` / `AppStateProvider.tsx` — state + provider.
- `demoLearners.ts` — eight demo personas + demo-state seeder.

See `docs/personalization-model.md` for the model, rules, and privacy limits.
