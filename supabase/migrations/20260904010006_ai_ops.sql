-- ---------------------------------------------------------------------------
-- 0006 — Server-managed AI usage, security events, import idempotency.
--
-- These are written by TRUSTED SERVER code (service role) only. Learners may
-- read their own usage; nobody writes them from the browser. AI counters are
-- incremented atomically (0007 RPC) so rate limits survive restarts and hold
-- across multiple app instances — unlike the current in-memory Map.
-- ---------------------------------------------------------------------------

-- One row per (user, UTC window bucket). Atomic upsert-increment in 0007.
create table public.ai_usage_counters (
  user_id       uuid not null references auth.users(id) on delete cascade,
  window_start  timestamptz not null,             -- truncated to the rate window
  count         int not null default 0 check (count >= 0),
  updated_at    timestamptz not null default now(),
  primary key (user_id, window_start)
);
alter table public.ai_usage_counters enable row level security;
create index idx_ai_counters_user on public.ai_usage_counters(user_id, window_start desc);

-- Minimal per-request record. Deliberately stores NO raw prompt/response text by
-- default — only metadata needed for limits/safety review and truthful mode.
create table public.ai_usage_events (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  mode          text not null check (mode in ('mock','live','off')),
  simulated     boolean not null,
  outcome       text not null,                    -- ok | refused | rate_limited | error
  prompt_len    int,
  created_at    timestamptz not null default now()
);
alter table public.ai_usage_events enable row level security;
create index idx_ai_events_user on public.ai_usage_events(user_id, created_at desc);

-- Minimal operational/security events (no learner PII, no secrets).
create table public.security_events (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references auth.users(id) on delete set null,
  event_type    text not null,
  detail        jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);
alter table public.security_events enable row level security;
create index idx_security_events_type on public.security_events(event_type, created_at desc);

-- Import/migration records make local→cloud import idempotent: the same source
-- payload (identified by its hash) can be submitted repeatedly without
-- duplicating data.
create type app.import_status as enum ('staged', 'applied', 'failed');

create table public.import_records (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  source_hash   bytea not null,                   -- sha256 of the imported payload
  status        app.import_status not null default 'staged',
  summary       jsonb not null default '{}'::jsonb,  -- imported/skipped/failed counts
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  -- Idempotency: one applied import per (user, payload hash).
  constraint uq_import_once unique (user_id, source_hash)
);
alter table public.import_records enable row level security;
create trigger trg_import_updated
  before update on public.import_records
  for each row execute function app.set_updated_at();
