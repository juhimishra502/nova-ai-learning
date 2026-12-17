-- ---------------------------------------------------------------------------
-- 0004 — Projects and resumable drafts (World Builder, AI Classifier, etc.).
--
-- Each project belongs to exactly one learner. Structured content lives in a
-- validated JSONB column (open-ended creative content is genuinely document-
-- shaped); it is NOT one global shared blob — every project is its own row,
-- keyed by (learner, project_type, id), and drafts are per learner+project.
-- Optimistic concurrency via `version` prevents silent overwrite of concurrent
-- edits.
-- ---------------------------------------------------------------------------

-- Fixed lookup of the editable project flows in the app.
create table public.project_types (
  key         text primary key,
  name        text not null
);
alter table public.project_types enable row level security;  -- readable to all authed (policy in 0007)
insert into public.project_types(key, name) values
  ('world_builder', 'World Builder'),
  ('ai_classifier', 'AI Classifier'),
  ('mission',       'Mission / Adventure')
on conflict (key) do nothing;

create type app.project_status as enum ('draft', 'active', 'complete', 'archived');

create table public.projects (
  id             uuid primary key default gen_random_uuid(),
  learner_id     uuid not null references public.learner_profiles(user_id) on delete cascade,
  project_type   text not null references public.project_types(key),
  title          text not null default 'Untitled' check (char_length(title) <= 200),
  status         app.project_status not null default 'draft',
  -- Structured, validated project content (shape enforced app-side + a light
  -- server check). Resumable draft state lives here so a refresh restores it.
  content        jsonb not null default '{}'::jsonb,
  -- Optimistic-concurrency token; bumped on every content write.
  version        int not null default 1,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
alter table public.projects enable row level security;
create index idx_projects_owner on public.projects(learner_id, project_type, updated_at desc);
create trigger trg_projects_updated
  before update on public.projects
  for each row execute function app.set_updated_at();

-- Guardrail: content must be a JSON object, and not absurdly large (256 KB).
alter table public.projects
  add constraint chk_projects_content_object
  check (jsonb_typeof(content) = 'object' and pg_column_size(content) <= 262144);
