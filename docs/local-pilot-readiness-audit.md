# Local pilot readiness audit

**Audit date:** 2026-08-26 · **Application version:** 0.1.0
**Scope:** supervised private preview (local mode — data in the browser only, no
cloud accounts, no live AI, no external analytics).

> Historical pre-hardening evidence has been moved to
> `docs/archive/local-pilot-readiness-pre-hardening.md`. This document describes
> only the **current** application.

## Release decisions

| Environment | Decision |
|---|---|
| **Supervised private preview** | **GO** — after the required checks pass (below). Owner-only, facilitator-supervised. |
| Unsupervised learner use | **NO-GO** — no staffed support/safety queue; supervision controls not in place. |
| Cloud account beta | **NO-GO** — Supabase/RLS/auth never verified (no Docker). |
| Public production release | **NO-GO** — no legal, privacy, child-safety, security, or operational review; no age assurance; no verified parental consent. |

## Current controls (implemented and verified)

- **Information routes:** `/privacy`, `/safety` (band-aware; nine safety facts),
  `/settings/privacy` (data controls + honest status), `/about` (version +
  feature status). All render and pass axe scans.
- **Data controls:** learner JSON export (excludes Parent PIN/secrets),
  per-learner deletion, **full "Delete all Nova data"** (Parent-Mode reauth +
  typed confirmation; clears only `nova.*` keys; preserves unrelated site data),
  reset preferences, reset recommendations.
- **Backup/restore:** versioned JSON backup excluding PIN/secrets; parse with
  size limit + prototype-pollution rejection + future-version rejection; preview;
  **atomic restore with rollback**.
- **Safe rendering:** no `dangerouslySetInnerHTML`/`innerHTML`/`eval`/
  `document.write`; learner text renders as escaped text.
- **Exports:** JSON excludes PIN/parent/auth; pilot export pseudonymized; CSV
  neutralizes spreadsheet formula-injection (`= + - @`, tab, CR).
- **Pre-save private-information warning:** on-device (never transmitted)
  email/phone/secret detection, conservative to avoid blocking ordinary writing.
- **Security headers + enforced production CSP:** `poweredByHeader:false`; CSP with
  `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'`, no `unsafe-eval` in production; Permissions-Policy
  disables camera/mic/geolocation/payment/USB/browsing-topics. Verified in E2E on
  every main route.
- **Real release scripts (fail on broken invariants):** `security:check`,
  `test:security`, `eval:all:offline`, `performance:check`, `env:validate`,
  `release:check`, `release:manifest`.

## Verified journeys (E2E, Chromium)

- **Discovery (age 12, Guided):** learning map → Fairness Detective (learner-first
  predict → inspect → test → reflect) → evidence saved → recommendation explained
  → **no external/live-AI request**.
- **Studio (age 15, Challenge):** Verification Lab in Studio presentation; support
  switch mid-mission preserves work; alternatives remain.
- **Maker Lab (age 18):** recommendations explain their reasons.
- **Parent Mode:** PIN-gated; learning data hidden until unlock.
- **Portfolio + print + case study;** Frostclaw idea-first.
- **Security:** headers/CSP present on every route; CSP does not break navigation;
  deterministic local mode makes **no external requests**.

## Safety / privacy properties

- **No external communication:** no `fetch`/XHR/`sendBeacon`/WebSocket in `src`;
  E2E asserts no OpenAI/Supabase/analytics requests.
- **No client-exposed secret:** only the intended Supabase *publishable* key name
  exists (empty in local mode); no API key or service-role key.
- **Local-only storage:** all data in `localStorage`; not encrypted account
  storage, and not protected from another person on the same browser profile —
  stated plainly on `/settings/privacy`.

## Remaining manual checks (recommended; non-blocking for a supervised preview)

- Screen-reader pass — **recorded as blocked** (not run here).
- Safari + Firefox (automated tests are Chromium-only).
- Real-device 200% zoom / high-contrast OS mode.
- In-browser backup → reset → restore smoke run (functions are unit-verified).

See `docs/accessibility-release-review.md` for the automated/manual/blocked split.
