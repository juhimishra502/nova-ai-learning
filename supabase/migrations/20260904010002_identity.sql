-- ---------------------------------------------------------------------------
-- 0002 — Identity: profiles, learner profiles, preferences, consent.
--
-- A `profile` is 1:1 with a Supabase Auth user (auth.users). Every account —
-- learner or parent — has exactly one profile. A `learner_profile` extends the
-- profile for accounts that are learners (13+ own their account; age 12 is
-- created but stays activation_status='pending_guardian' until a linked guardian
-- consents). Ownership everywhere is the auth user id; never a client value.
-- ---------------------------------------------------------------------------

-- Account role. Independent adults are learners who set up without a guardian.
create type app.account_type as enum ('learner', 'parent');
create type app.learner_activation as enum ('pending_guardian', 'active', 'suspended');

create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  account_type  app.account_type not null,
  display_name  text not null check (char_length(display_name) between 1 and 80),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
alter table public.profiles enable row level security;
create trigger trg_profiles_updated
  before update on public.profiles
  for each row execute function app.set_updated_at();

create table public.learner_profiles (
  id                 uuid primary key default gen_random_uuid(),
  -- The learner's OWN auth account. Unique => one learner_profile per account.
  user_id            uuid not null unique references auth.users(id) on delete cascade,
  birth_year         int  not null check (birth_year between 1900 and 2100),
  -- Denormalized age band captured at setup for guardian gating (12 => under-13).
  requires_guardian  boolean not null default false,
  activation_status  app.learner_activation not null default 'active',
  theme_id           text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
alter table public.learner_profiles enable row level security;
create index idx_learner_profiles_user on public.learner_profiles(user_id);
create trigger trg_learner_profiles_updated
  before update on public.learner_profiles
  for each row execute function app.set_updated_at();

-- Per-learner preferences / theme / immersive settings (validated JSON is fine
-- for open-ended settings; core fields are columns).
create table public.learner_preferences (
  learner_id  uuid primary key references public.learner_profiles(user_id) on delete cascade,
  theme_id    text,
  settings    jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);
alter table public.learner_preferences enable row level security;
create trigger trg_learner_prefs_updated
  before update on public.learner_preferences
  for each row execute function app.set_updated_at();

-- Consent records: guardian consent (age-12 activation) and AI-Lab consent.
-- Append-only history; current state derived from latest non-revoked row.
create type app.consent_kind as enum ('guardian_activation', 'ai_lab', 'data_processing');

create table public.consent_records (
  id            uuid primary key default gen_random_uuid(),
  learner_id    uuid not null references public.learner_profiles(user_id) on delete cascade,
  -- Who granted it: the guardian (parent) account, or the learner themselves.
  granted_by    uuid not null references auth.users(id),
  kind          app.consent_kind not null,
  granted       boolean not null,
  version       text not null default 'v1',
  created_at    timestamptz not null default now(),
  revoked_at    timestamptz
);
alter table public.consent_records enable row level security;
create index idx_consent_learner_kind on public.consent_records(learner_id, kind, created_at desc);
