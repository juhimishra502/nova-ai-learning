# Parent Mode (Chunk 7)

A calm, PIN-gated overview at `/parent` that helps a linked parent understand
what their learner **created**, **completed**, and the **observable thinking
behaviours** they practised — with strict privacy. Everything stays on the
device; nothing is sent to a server; there are no analytics.

**Parent Mode never shows** intelligence/IQ/cognitive/ability scores,
percentiles, rankings, comparisons with other learners, unsupported learning
claims, diagnoses, "weakest skill", or "smart/slow" labels.

## Parent access flow

1. If several parent profiles exist, the parent picks one.
2. They enter the 4-digit **Parent Mode PIN**, verified with the existing
   `verifyPin` (salted PBKDF2 hash).
3. Only learners linked **both ways** (in `parent.learnerIds` AND with
   `learner.parentId === parent.id`) are unlocked.

The plain PIN lives only in the gate component's local state and is cleared
after every attempt. It is never written to AppState, localStorage, the URL,
error messages, console, or analytics.

## Local-session behaviour

On unlock, a session is written to **sessionStorage** (`nova.parent.session.v1`)
holding only `{ parentId, unlockedAt, lastActivityAt }` — never the PIN or its
hash. sessionStorage is cleared when the tab closes. Parent Mode **auto-locks
after 10 minutes of inactivity**; valid interaction resets the timer. A **Lock
Parent Mode** button locks immediately; auto-lock and manual-lock each show a
message on the gate, plus a "Return to learner home" action.

## PIN limitation

This is a **local demo gate, not production authentication**. A 4-digit PIN has
~10k combinations; client-side rate limiting is a convenience, not strong
security. Do not treat it as real access control.

## Failed-attempt cooldown

After **5 failed attempts**, a **30-second local cooldown** starts (stored in
sessionStorage). It is never a permanent lock — attempts reset afterward. The
error is neutral ("That PIN didn't match") and never reveals whether the profile
or the hash was wrong, nor echoes the attempted PIN. The gate is keyboard- and
screen-reader-accessible (error in an `alert` region, countdown in a `status`
region). **Client-side rate limiting is not strong security.**

## Learner isolation

`linkedLearners(parent, learners)` returns only both-way-linked learners.
`buildParentDashboard` returns `null` for any learner not linked to the selected
parent. Independent age-18 learners, learners linked to another parent, and all
of their sessions/evidence/artifacts are never shown.

## Dashboard metrics

`buildParentDashboard` (pure, deterministic, learner-isolated): current streak,
active learning days (unique local dates), completed activities, creations,
active projects, domains practised, hint usage, AI issues detected, iterations,
final explanations, observable learning moments, Thinking Powers, learning
domains, recent creations, an activity timeline, conversation starters, current
preferences/support/accessibility. No scores, percentiles, ranks, grades, or
comparisons anywhere.

## Evidence-language rules

Evidence counts become plain statements using **Observed / Practised / Completed
/ Explained / Tested / Changed** (e.g. "Questioned or detected an AI issue 3
times."). Never **Mastered / Failed / Weak / Behind / Above or below average /
Gifted / Low ability**. A missing event means **"Not observed in Nova yet."** —
never that the learner cannot do it. Thinking Powers show observation counts
(never percentages, ranks, or red/yellow/green labels) and allow zero.

## Private-feedback behaviour

When the learner has **Private feedback** on, recent creations show "Detailed
reflection is private to the learner." and the raw reflection is withheld from
the dashboard. Parent Mode provides **no link that bypasses this** (it does not
deep-link to the learner's creation detail, which would reveal the reflection).

## Parent controls

A parent can change the learner's **daily goal**, **default support level**, and
**accessibility/presentation** toggles (larger text, reduced motion, higher
contrast, visual instructions, reduced reading density, captions, extended time,
private feedback) via the existing `UPDATE_LEARNER` reducer. The UI explains
that support changes guidance (not ability), accessibility changes presentation
(not objectives), and that changes should be discussed with the learner (who can
also change them). Parent Mode **cannot** disable idea-first safeguards,
comparison, reflection, or verification, enable sharing, edit evidence, delete
specific evidence, or change Thinking Power counts.

## Think-first safeguards

Shown **read-only and always On**: learner idea before AI, commitment before AI
output, comparison with AI, learner judgment, testing, reflection, and
learner/AI contribution separation. There are no controls to disable them.

## Sharing status

Read-only: Public sharing **Off**, External sharing **Not available**, Public
learner profile **Not available**. No toggles, no feed, no external links.

## Change Parent PIN

Requires the current PIN (verified first), a new 4-digit PIN, and confirmation.
The new PIN is hashed with a **new random salt**; neither PIN is stored in plain
text; all fields are cleared afterward; Parent Mode stays unlocked. Failure
shows a neutral error.

## Data export

Exports **one linked learner** as JSON (format version, export date, learner
profile, preferences, evidence, domain progress, sessions, activities,
artifacts). It **excludes** the parent PIN hash/salt, parent session, cooldown,
other parents, and other learners. It downloads locally via the browser — never
sent to a server — with a clear filename.

## Data deletion

The atomic `DELETE_LEARNER` reducer removes one learner's profile, parent link,
evidence, domain progress, sessions, activities, and artifacts, and safely
updates the active-learner selection. The UI requires: Parent Mode unlocked, the
exact learner selected, the learner's **display name typed**, the **current PIN**
verified, and a **final confirmation** — then clears any setup draft that
references the learner. Other learners and the parent are preserved. Local
deletion cannot be undone. **Reset Demo Data is separate** (replaces all local
data with fictional examples; also confirmed), never triggered from the same
click.

## Independent age-18 limitation

Independent age-18 learners have **no linked parent** and are never shown in
Parent Mode. Direct navigation to `/parent` shows either "No parent profile
available" (when none exist) or parent selection (when parents exist). No
automatic parent relationship is created. A later self-service privacy screen
can manage independent-learner data.

## Learner transparency

A "What Parent Mode shows" disclosure on the learner's Home explains what a
linked parent can see (completed activities, creations, observable Thinking
Power evidence, support settings, activity dates) and cannot see (any
intelligence score, comparisons, or private reflection when private feedback is
on). It exposes no PIN or controls.

## Accessibility

Semantic HTML + CSS only (no chart library); all data is accessible text/lists,
not colour-only. Keyboard navigation, visible focus, error `alert`/`status`
regions, 44px touch targets, reduced motion (no learner celebration animations
in Parent Mode), and responsive layouts at 320/768/1440.

## Manual test results

Verified headless (Chrome), seed = Parent A (two linked learners), Parent B (one
unrelated learner), one independent age-18:

- Wrong PIN → neutral error, **no protected data** shown; correct PIN unlocks.
- Independent learner and the other parent's learner **never appear**.
- Switching learners shows **isolated** data; date range works.
- Private feedback hides the raw reflection.
- Daily-goal and support changes persist to the learner; PIN change makes the
  old PIN fail and the new PIN work; Lock/Unlock works.
- Delete removed only that learner (profile, artifact, parent link), keeping the
  other learner, the independent learner, and the parent.
- No horizontal overflow, no console errors, no hydration warnings at
  320/768/1440.

## Production-security gaps

The PIN gate and cooldown are **local demo conveniences only**: no server auth,
no encryption at rest, no real rate limiting, and anyone with local storage
access could read or alter the data. Do not use this to protect sensitive
information.
