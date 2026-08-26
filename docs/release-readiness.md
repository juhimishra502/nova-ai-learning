# Release readiness

Nova is a **demo-ready MVP** — a polished, coherent, tested build suitable for a
supervised usability pilot. It is **not** a production, publicly-deployed, or
"legally compliant" product. This document records what is done, how it is
verified, and the boundaries that are deliberately not crossed.

## What "demo-ready MVP" means here

- Runs entirely in the browser. No backend, no accounts, no network calls, no
  external analytics, no live AI.
- All data (profiles, creations, evidence, pilot feedback) lives in
  `localStorage` under a versioned, migrating schema.
- Two missions are fully playable end to end; a portfolio, case studies, a print
  view, a privacy page, a guided demo, and an optional local pilot-feedback layer
  round out the experience.

## Feature status

| Area | Status |
| --- | --- |
| Design system + app shell | ✅ |
| Data foundation (versioned persistence, reducer) | ✅ schema v5 |
| First-time setup (age-gated, parent linkage) | ✅ |
| Home + mission discovery (personalized, deterministic) | ✅ |
| Frostclaw Creature Lab (playable) | ✅ |
| Moonlight Market Prompt Quest (playable) | ✅ |
| Parent Mode (PIN-gated, local export, deletion) | ✅ |
| Creations portfolio (search / filter / sort) | ✅ |
| Case study + print view | ✅ |
| Privacy page | ✅ |
| Guided demo (fresh + showcase, reset/leave) | ✅ |
| Storage resilience (validate, migrate, recover) | ✅ |
| Pilot feedback (learner + parent, local-only) | ✅ |
| Pilot signals + pseudonymized export | ✅ |
| Remaining catalog missions | ⏳ coming-soon (not playable) |

## Verification

Commands run for this release (run sequentially, not in parallel):

| Check | Command | Result |
| --- | --- | --- |
| Unit + component tests | `npm test` | ✅ 20 files, 295 tests passing |
| Lint (zero warnings) | `npm run lint` | ✅ clean |
| Type check | `npx tsc --noEmit` | ✅ clean |
| Production build | `npm run build -- --webpack` | ✅ (see note) |
| E2E + accessibility | `npm run test:e2e` | ✅ 8 tests passing |
| Coverage | `npm run test:coverage` | ✅ 93% statements overall |

> Update the numbers above whenever the suites change. The e2e suite requires a
> one-time `npm run test:e2e:install` to fetch Chromium; the binary downloaded
> and the tests ran successfully on the release machine.

### Test coverage highlights

- **Pilot** (`tests/pilot.test.ts`, `tests/pilot-components.test.tsx`): rating +
  comment hygiene, deterministic feedback builders, reducer upsert/delete,
  schema v5 migration + sanitization, descriptive signals (insufficient-sample
  handling), pseudonymized export (no names/PIN/comments by default, consent-gated
  comments, stable CSV headers), and the learner/parent feedback UI
  (appears-after-save, skippable, never alters support level, no
  ranking/intelligence wording).
- **Release hardening** (`tests/chunk8.test.ts`): guided-demo state detection,
  cross-profile isolation in exports, comprehensive learner-deletion cleanup, and
  storage-corruption recovery.
- **E2E** (`e2e/journey.spec.ts`, `e2e/a11y.spec.ts`): real user journeys and axe
  scans on the landing, privacy, home, missions, creations, case-study, print,
  parent, and both mission routes, failing on any serious/critical violation.

## Accessibility

- Axe scans run against nine+ routes and fail the build on serious/critical
  violations.
- Reduced-motion, high-contrast, larger-text, and dyslexia-friendly preferences
  are respected; controls meet a 44px touch target; forms use focus-managed error
  summaries and screen-reader labels.

## Known limitations (intentional)

- **Not production security.** The Parent PIN is a local convenience gate stored
  as a salted hash; it is not authentication.
- **Single device.** Data does not sync; clearing browser storage erases it.
- **No sharing.** No public profiles, share links, feeds, or comments.
- **Deterministic simulators.** "Nova's alternative" and the "AI Artist" are
  local, deterministic simulators — not live AI.
- **No scores about people.** Nothing produces an intelligence, ability,
  cognitive, or personality score, and nothing labels a learner.

## Explicitly out of scope

Live AI, backend, auth accounts, external analytics, advertising, public
sharing, social feeds, student rankings, ability/intelligence/personality
scoring, automatic psychological profiling, production deployment, and payments.
