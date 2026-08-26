# Chunk 11 — data-foundation groundwork (partial; cloud deferred)

## Summary

Chunk 11 asked for the first production data foundation: guardian/adult accounts,
consent records, **local Supabase** storage, strict RLS, an explicit
local→cloud import, and account export/deletion.

**A hard environmental blocker prevents building and verifying the Supabase parts
in this environment.** Per the chunk's own rules — *"If the local Supabase stack
cannot start, report the blocker,"* *"Do not substitute mocked tests for the
required database tests,"* *"Do not claim that database tests passed if Supabase
did not run"* — the security-critical cloud work (migrations, RLS, pgTAP, auth
routes, cloud import/export/deletion, account e2e) was **deferred** rather than
written blind and unverified.

This session implemented only the **environment-independent, verifiable**
groundwork. Local demo mode is unchanged and all existing checks stay green.

## The blocker

- Supabase local development requires **Docker** (it runs Postgres, GoTrue Auth,
  PostgREST, etc. as containers).
- This environment has **no container runtime** at all: `docker`, `podman`,
  `colima`, `orbstack`, `nerdctl`, and `lima` are all absent.
- The Supabase CLI is not installed, and network installs timed out.
- Therefore `npx supabase start` / `db reset` / `test db`, the pgTAP database
  tests, RLS verification, and the `test:e2e:account` journeys **cannot run**.

To unblock: install a container runtime (e.g. Docker Desktop / Colima) and the
Supabase CLI, then the deferred work can be implemented and verified against a
real local stack.

## What was implemented this session (verifiable)

- **Data-mode config** — `src/lib/config/dataMode.ts`. Reads
  `NEXT_PUBLIC_NOVA_DATA_MODE` (`local` default, or `supabase`). Only reads
  `NEXT_PUBLIC_*` values, so it is client-safe. Fails loudly with a clear,
  secret-free `DataModeConfigError` when cloud mode is selected without config;
  never guesses on an unknown value.
- **Persistence boundary** — `src/lib/persistence/`. A typed `NovaRepository`
  interface plus:
  - `LocalNovaRepository` — the working localStorage adapter (delegates to the
    existing, tested `storage` functions).
  - `SupabaseNovaRepository` — a **placeholder** that fails loudly (no
    `@supabase/*` dependency, no network, no SQL). It exists so cloud mode never
    silently falls back to local (which could mislead a user into thinking their
    work synced).
  - `createRepository()` — selects the adapter from the data mode; asserts cloud
    config before returning the cloud adapter.
- **`.env.example`** — documents `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NOVA_PARENT_GATE_SECRET` (server-only),
  and `NEXT_PUBLIC_NOVA_DATA_MODE`, with explicit warnings: never commit
  `.env.local`, never expose the gate secret or a service-role key to the client.
- **Tests** — `tests/chunk11-groundwork.test.ts` (16 cases): mode resolution,
  loud failure on misconfiguration, repository selection (no silent fallback),
  local round-trip + save-failure reporting, and the cloud placeholder's
  fail-loud behavior.
- **Docs** — this file and `docs/legal-review-required.md`.

The `AppStateProvider` still calls the local `storage` functions directly and is
**not** rewired to the repository yet — that migration is deferred with the rest
of the cloud work to avoid changing verified, working behavior.

## Intended design (DEFERRED — not implemented, not verified)

Captured here so the design is not lost. None of this exists in code yet.

### Account roles
- **Guardian**: owns learner profiles (ages 12–17), records consent, starts
  learner mode, opens Parent Mode after reauthentication, exports/withdraws/
  deletes owned data.
- **Adult learner (18)**: an independent account owning a single learner profile;
  no guardian consent required; manages, exports, and deletes their own data.
- Under-18s never get independent accounts; no learner email for under-18s; no
  social or phone login in this chunk.

### Ownership & isolation
- Every private row is owned via `owner_user_id` (or `guardian_user_id` for
  consent). RLS keyed on `auth.uid()` enforces that a user reads/writes only
  their own rows; owner reassignment is forbidden; consent cannot be forged for
  an unowned learner.

### Tables (intended)
`account_profiles`, `learners`, `consent_records` (append-only events:
`core_product` / `optional_pilot_research`, actions `granted` / `withdrawn`),
`learner_preferences`, `mission_sessions`, `creations`, `pilot_feedback`. No
birth dates; store current age only, with periodic re-confirmation. No hidden
psychological profiles; no ability/intelligence scores.

### RLS (intended)
RLS enabled on every exposed table; default grants revoked from `anon` /
`authenticated`, then minimal per-operation policies (separate SELECT / INSERT /
UPDATE / DELETE — never one broad `FOR ALL`). Indexes on policy filter columns.
No RLS-bypassing views; security-definer functions only if unavoidable (private
schema, fixed search path, revoked public execute, focused tests).

### Consent experience (intended)
Guardian consent required before cloud storage for minors; unchecked controls;
optional pilot consent separate and off by default; declined consent keeps the
profile in **local demo mode** (never blocked). The guardian checkbox is an
assertion, not verified parental consent.

### Parent Mode in account mode (intended)
Authenticated guardian + password reauthentication; a short-lived (≤10 min)
server-signed, HTTP-only, `SameSite=Strict` parent-elevation cookie; never store/
log/URL/localStorage the password; clear elevation on exit, sign-out, expiry, or
account change. Shared-device separation still needs a full security review.

### Import / export / deletion (intended)
Explicit `/account/import` (preview counts, select profiles, require consent for
minors, confirm, idempotent, preserve timestamps/contributions/revisions, report
skips, never delete local, never import PINs/secrets). Authenticated JSON export
of owned data only (never secrets/tokens/cookies/keys). Consent withdrawal
disables new cloud writes, marks the learner inactive, keeps export/deletion
available. Transactional learner deletion gated by reauthentication + typed
display-name confirmation.

## Deferred verification (could not run here)
`npx supabase db reset`, `npx supabase test db` (pgTAP), `npm run test:e2e:account`.
These, plus the migrations, RLS policies, auth routes, adapters, and import/
export/deletion flows, are the next step **once a container runtime is available**.

## Multi-device conflict resolution
Explicitly out of scope for Chunk 11 and deferred to a later chunk.
