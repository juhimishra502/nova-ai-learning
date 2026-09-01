# Nova "AI Lab" — online, real-model mode (design for review)

**Status:** Draft for approval. **No code yet.** This describes *what we'd build*
and *what it requires* so you can decide before we start.

**Audience:** Real learners, ages 12–18 (production). That sets the bar: this is
built to a child-safety + privacy standard, not a quick demo.

---

## 1. Goal & principle

Teach kids to **build with real AI** — not just watch deterministic simulations
(today's Frostclaw / Prompt Quest are clever *fakes*). To do that honestly, one
part of Nova needs to talk to a **real model**.

**Core principle: contain the online part.** Only a single, gated **AI Lab**
mode goes online. Everything else in Nova — the concept tutor, missions, home,
profiles, data — **stays offline and local**, exactly as it is now. We are not
"making Nova online"; we're adding one carefully-fenced online room.

Nova's pedagogy carries over unchanged: **thinking first, AI second** — the kid
commits their own idea before the model responds, then compares and critiques.

---

## 2. Non-negotiables (because it's real minors)

1. **No API keys in the browser, ever.** The client never holds a provider key
   or calls a provider directly. All model calls go through **our own backend
   proxy**.
2. **Moderation on both sides.** Every learner input and every model output
   passes a safety check before it's used/shown.
3. **Parental consent + Parent-Mode gating.** AI Lab is off by default and must
   be switched on by a parent/guardian, per learner.
4. **Data minimization.** No names, emails, or profile data are sent to the
   model. Prompts are stripped to the learning task only.
5. **Auditable & rate-limited.** Per-learner rate limits, spend caps, and a log
   of interactions available in Parent Mode.
6. **Reversible & fenced.** AI Lab can be turned off globally with a flag; when
   off, Nova is byte-for-byte the offline app it is today.

---

## 3. Architecture

```
Learner (browser, Nova client)
   │  1. learner commits their own idea (offline, as today)
   │  2. sends the *task* (no PII) to →
   ▼
Nova AI-Lab backend  (our server — the only new online piece)
   │  • holds the provider API key (server-side secret)
   │  • input moderation + prompt-injection guard
   │  • injects a fixed, age-appropriate system prompt
   │  • rate-limit + spend-cap per learner
   │  • output moderation before returning
   ▼
Model provider API (Claude / OpenAI / etc.)
```

- **Client CSP stays strict everywhere except AI Lab.** For the AI-Lab route
  only, `connect-src` is widened to **our backend origin only** — never a
  third-party model host directly. The rest of the app keeps `connect-src
  'self'`. The security tests get a scoped exception for that one origin.
- **Backend** is a small service (e.g. a serverless function / Node service).
  It is the trust boundary: keys, moderation, limits, and logging all live here.
- **`FEATURE_STATUS.liveAi`** (already a flag in `src/lib/version.ts`, currently
  off) becomes the global switch. Off → AI Lab route is hidden and inert.

---

## 4. Safety guardrails (backend)

| Layer | What it does |
|-------|--------------|
| Input moderation | Screens the learner's text for unsafe content before any model call; blocks + gives a kind message if flagged. |
| Prompt-injection guard | Learner text is treated as *data*, wrapped, never as system instructions; the system prompt is fixed server-side. |
| System prompt | Locks the model to age-appropriate, educational, on-topic behaviour; refuses off-limits topics. |
| Output moderation | Screens the model's reply before it reaches the child; blocks/rewrites if needed. |
| Rate & spend caps | Per-learner request/day + a hard monthly spend ceiling; fails safe (shows offline fallback) when hit. |
| Audit log | Stores prompts/responses (minimised) for Parent-Mode review + abuse handling, with a retention limit. |
| No PII | Server rejects requests that carry identifiers; only the learning task is forwarded. |

---

## 5. Privacy & compliance (needs a real legal review — I am not a lawyer)

Because this sends children's inputs to a third party, this needs proper counsel
before launch. Flags to raise with them:

- **India (DPDP Act 2023):** verifiable **parental consent** for processing a
  child's (<18) data, and no tracking/targeted content. Relevant since the
  syllabus focus is CBSE/ICSE.
- **COPPA (US):** applies to under-13 — Nova starts at 12, so it's in scope for
  12-year-olds if any US users.
- **GDPR-K (EU):** parental consent for under-16 (varies by country).
- Decisions needed: **data residency**, **retention window**, a **Data
  Processing Agreement with the model provider**, and whether the provider may
  train on the data (**must be: no**).

**Recommendation:** ship AI Lab **disabled**, and turn it on per region only
after consent flow + DPA are in place.

---

## 6. Provider & cost (open decision)

- Any major provider works behind our proxy (Anthropic Claude, OpenAI, etc.).
  For a kids' product, pick one with a strong safety/moderation story and a DPA
  that forbids training on the data.
- Cost is **per token** — bounded by our rate limits + monthly spend cap. We set
  a ceiling (e.g. $X/month) and the Lab degrades to the offline experience when
  it's reached, so cost can never surprise you.
- Needs from you: **which provider**, a **budget ceiling**, and **where the
  backend is hosted**.

---

## 7. What the kid actually does in AI Lab (pedagogy)

Keeps "thinking first, AI second". Candidate activities:

1. **Prompt Lab** — the kid writes a prompt, predicts the output, *then* sees the
   real model's response, and revises. Teaches prompting with real feedback.
2. **Build-a-mini-helper** — design a small assistant (its rules, tone, task),
   test it live, iterate.
3. **Critique the AI** — the kid solves a task first, the model attempts it, and
   the kid evaluates where the AI was right/wrong (bias, errors, made-up facts).
4. **Explain-back** — the kid teaches a concept; the model role-plays a curious
   learner asking questions.

All wrap the existing "commit your own idea first / compare / reflect"
safeguards, so AI stays a tool, not a crutch.

---

## 8. Phased delivery (each phase is a stop/go gate)

- **P0 — Backend skeleton:** proxy service, key management, one model call behind
  the `liveAi` flag; no UI. Prove the trust boundary works.
- **P1 — Safety spine:** input/output moderation, injection guard, rate + spend
  caps, audit log. Nothing ships to a child without this.
- **P2 — Consent & gating:** Parent-Mode toggle per learner + parental-consent
  flow; AI-Lab route hidden until consented.
- **P3 — First activity:** ship *one* activity (Prompt Lab) end-to-end.
- **P4 — Pilot:** small, supervised pilot; review logs; tune guardrails.
- **P5 — Expand:** more activities once P1–P4 hold up.

---

## 9. Risks & open decisions (need your input)

| Decision | Options / note |
|----------|----------------|
| Model provider | Anthropic / OpenAI / other — pick one with a no-training DPA. |
| Backend hosting | Serverless vs a small service; region matters for data residency. |
| Budget ceiling | Monthly $ cap that bounds cost + rate limits. |
| Consent owner | Who builds/owns the parental-consent + legal review. |
| Data retention | How long we keep AI-Lab logs (shorter is safer). |
| Rollout regions | Start where consent/DPA are ready; keep off elsewhere. |

---

## 10. What stays the same

Everything except AI Lab. The offline concept tutor (60 concepts, classes 5–12,
CBSE·ICSE), missions, profiles, and local-only storage are untouched, and the
strict offline CSP still governs every route but the one AI-Lab endpoint.
