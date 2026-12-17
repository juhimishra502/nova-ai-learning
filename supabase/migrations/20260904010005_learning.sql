-- ---------------------------------------------------------------------------
-- 0005 — Missions, evidence, progress, goals, feedback.
--
-- Mission attempts carry resumable checkpoints; artifacts are the produced work.
-- Evidence is append-only (the source of truth for progress, which is derived,
-- never a stored score). All rows are owned by a single learner.
-- ---------------------------------------------------------------------------

create type app.attempt_status as enum ('in_progress', 'completed', 'abandoned');

create table public.mission_attempts (
  id            uuid primary key default gen_random_uuid(),
  learner_id    uuid not null references public.learner_profiles(user_id) on delete cascade,
  mission_key   text not null,
  status        app.attempt_status not null default 'in_progress',
  -- Resumable checkpoint state (stage, choices, partial answers).
  checkpoint    jsonb not null default '{}'::jsonb,
  version       int not null default 1,
  started_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  completed_at  timestamptz
);
alter table public.mission_attempts enable row level security;
create index idx_attempts_owner on public.mission_attempts(learner_id, mission_key, updated_at desc);
create trigger trg_attempts_updated
  before update on public.mission_attempts
  for each row execute function app.set_updated_at();

create table public.mission_artifacts (
  id           uuid primary key default gen_random_uuid(),
  learner_id   uuid not null references public.learner_profiles(user_id) on delete cascade,
  attempt_id   uuid references public.mission_attempts(id) on delete set null,
  mission_key  text not null,
  kind         text not null,
  data         jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
alter table public.mission_artifacts enable row level security;
create index idx_artifacts_owner on public.mission_artifacts(learner_id, created_at desc);

-- Append-only evidence. A unique key allows idempotent event submission
-- (dedupes double-submits with the same client-supplied event id).
create table public.learner_evidence (
  id            uuid primary key default gen_random_uuid(),
  learner_id    uuid not null references public.learner_profiles(user_id) on delete cascade,
  client_event_id text,                            -- for idempotent submission
  mission_id    text,
  domain        text not null,
  type          text not null,
  metadata      jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now(),
  constraint uq_evidence_client_event unique (learner_id, client_event_id)
);
alter table public.learner_evidence enable row level security;
create index idx_evidence_owner on public.learner_evidence(learner_id, created_at desc);

-- Curriculum evidence (append-only) and per-learner goals (mirrors the current
-- AppState arrays, now per-learner rows rather than one blob).
create table public.curriculum_evidence (
  id           uuid primary key default gen_random_uuid(),
  learner_id   uuid not null references public.learner_profiles(user_id) on delete cascade,
  client_event_id text,
  skill        text not null,
  data         jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  constraint uq_curr_client_event unique (learner_id, client_event_id)
);
alter table public.curriculum_evidence enable row level security;
create index idx_curr_owner on public.curriculum_evidence(learner_id, created_at desc);

create table public.learner_goals (
  id           uuid primary key default gen_random_uuid(),
  learner_id   uuid not null references public.learner_profiles(user_id) on delete cascade,
  goal_key     text not null,
  data         jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint uq_goal unique (learner_id, goal_key)
);
alter table public.learner_goals enable row level security;
create trigger trg_goals_updated
  before update on public.learner_goals
  for each row execute function app.set_updated_at();

-- Feedback can come from a learner or a parent (pilot feedback panel).
create table public.user_feedback (
  id           uuid primary key default gen_random_uuid(),
  author_id    uuid not null references auth.users(id) on delete cascade,
  learner_id   uuid references public.learner_profiles(user_id) on delete set null,
  rating       int check (rating between 1 and 5),
  body         text check (char_length(body) <= 4000),
  created_at   timestamptz not null default now()
);
alter table public.user_feedback enable row level security;
create index idx_feedback_author on public.user_feedback(author_id, created_at desc);
