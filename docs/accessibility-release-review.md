# Accessibility release review

**Date:** 2026-08-26 · **Version:** 0.1.0 · Local pilot RC.

This separates **automated**, **manual (performed)**, and **blocked** checks. No
formal accessibility certification is claimed.

## Automated (performed — passing)

axe-core (WCAG 2.0/2.1 A + AA) runs in E2E on: landing, privacy, home, missions,
creations, case study, print, parent, learn map, concept page, learning settings,
Fairness Detective, Verification Lab, safety, about, privacy settings. **No
serious or critical violations.**

## Manual — spot-verified from implementation

| Check | Result | Evidence |
|---|---|---|
| Keyboard-only operation | Pass (spot) | All interactive controls are native `<button>`/`<a>`/`<input>`/`<select>`/`<textarea>`; OptionChips are buttons; mission flow (Continue/Back/Finish) is keyboard-reachable — exercised in E2E via role-based clicks. |
| Visible focus | Pass (spot) | `focus-visible:ring-2` on inputs and controls. |
| Form labels | Pass (spot) | Fields use `<label>`/`TextField`/`SelectField` with associated labels. |
| Touch targets | Pass (spot) | Buttons use `min-h-touch` (44px). |
| Reduced motion | Pass (spot) | Respected via preference; no autoplaying motion in new routes. |
| Status announcements | Pass (spot) | Save status + flash notes use `role="status"`; PII warnings use `role="alert"`. |
| Heading order / landmarks | Pass (spot) | Pages use `PageHeader` (h1) then h2/h3; `main` landmark from the shell. |

## Blocked — NOT performed (do not claim as passed)

- **Screen-reader testing** (VoiceOver/NVDA/JAWS): **BLOCKED** — not run in this
  environment.
- **Real-device 200% zoom** and **high-contrast OS mode**: **BLOCKED** — only
  emulated viewports were used.
- **Safari / Firefox**: **BLOCKED** — automated tests are Chromium-only.
- **Modal focus trap/return** on the new file-restore and reauth flows:
  **partially verified** structurally; a manual screen-reader pass is still needed.

## Recommendation

Automated accessibility is green and the manual spot-checks pass. A screen-reader
pass and cross-browser check remain recommended before wider (unsupervised) use;
for a **supervised** pilot with a facilitator present, they are low-risk residuals.
