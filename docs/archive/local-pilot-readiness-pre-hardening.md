# Local pilot readiness — PRE-HARDENING archive (historical)

> **Historical record only.** This snapshot predates the local-hardening pass. It
> describes an earlier state in which several controls were not yet built. Every
> item marked "absent/missing/not defined" below has since been **implemented and
> verified** — see `docs/local-pilot-readiness-audit.md` for the current state.
> Do not treat this file as the current status.

## Prior decision (pre-hardening): CONDITIONAL GO (supervised local pilot)

No P0 findings; no privacy leak; no data loss during normal use; all four missions
and the three learner journeys completed; safety-critical negatives verified. The
gaps at that time were missing release/hardening tooling and a few informational
routes — each a documented low-risk limitation with a facilitator workaround.

The other three decisions were NO-GO: unsupervised local use, cloud account beta
(Docker/RLS never verified), and public production release.

## Feature verification table (as of the pre-hardening audit)

| Feature | Status then |
|---|---|
| Local data mode default | Verified |
| No live AI | Verified |
| No external analytics | Verified |
| Cloud mode disabled | Verified |
| Four missions playable | Verified |
| Learner-first idea gating | Verified |
| Deterministic recommendations | Verified |
| Schema migration/recovery | Verified |
| Per-learner deletion | Verified |
| JSON export excludes PIN/secrets | Verified |
| Pseudonymized pilot export | Verified |
| CSV formula neutralization | Fixed in that audit |
| Accessibility (axe) | Verified (15 routes) |
| `/privacy` route | Verified |
| `/safety` route | Absent then (now built) |
| `/settings/privacy` route | Absent then (now built) |
| `/about` route | Absent then (now built) |
| Pre-save private-info warning | Absent then (now built) |
| Backup / restore | Absent then (now built) |
| Full "delete all Nova data" | Absent then (now built) |
| Security headers / CSP | Absent then (now built) |
| `security:check`/`test:security` | Not defined then (now real scripts) |
| `eval:all:offline`/`performance:check`/`env:validate` | Not defined then (now real scripts) |
| `release:check`/`release:manifest` | Not defined then (now real scripts) |

## Baseline commands (pre-hardening run)

| Command | Result then |
|---|---|
| `npm test` | 355 passed (25 files) |
| `npm run content:validate` | 13 passed |
| `npm run security:check` | script not defined |
| `npm run test:security` | script not defined |
| `npm run eval:all:offline` | script not defined |
| `npm run performance:check` | script not defined |
| `npm run env:validate` | script not defined |
| `npm run lint` | zero warnings |
| `npx tsc --noEmit` | clean |
| `npm run build -- --webpack` | 21 routes |
| `npm run test:e2e` | 13 passed |
| `npm run release:check` | script not defined |
| `npm run release:manifest` | script not defined |
| `npm audit --omit=dev` | 0 vulnerabilities |

## Findings and fixes (pre-hardening)

- **P0:** none found.
- **P1 (fixed):** CSV export did not neutralize spreadsheet formula-injection in
  free-text comment cells. Fixed by apostrophe-prefixing cells beginning with
  `= + - @`, tab, or CR; regression test added.
- **P2 / limitations (later resolved by the hardening pass):** missing `/safety`,
  `/settings/privacy`, `/about`, pre-save private-info warning, backup/restore,
  security headers/CSP, and release/eval tooling.

## Facilitator workarounds noted at the time

- Backup via per-learner JSON export in Parent Mode (superseded by in-app backup).
- Isolation via separate browser profiles.
- Safety framing via the facilitator + `/privacy` (now also `/safety`).
- Verbal private-info instruction (now also an on-device warning).
