-- ---------------------------------------------------------------------------
-- 0003 — Parent ⇄ learner relationships and invitations.
--
-- A parent links to a learner ONLY through a verified, single-use, expiring
-- invitation that the other side accepts. Neither side can claim an arbitrary
-- account id: the link row is created by an accepted invitation (a SECURITY
-- DEFINER RPC in 0007), not by a direct client insert.
-- ---------------------------------------------------------------------------

create type app.link_status as enum ('active', 'revoked');

create table public.parent_learner_links (
  id               uuid primary key default gen_random_uuid(),
  parent_user_id   uuid not null references auth.users(id) on delete cascade,
  learner_user_id  uuid not null references public.learner_profiles(user_id) on delete cascade,
  status           app.link_status not null default 'active',
  -- Scoped permissions: which learner records the parent may READ. Defaults to
  -- progress + projects, never raw AI conversations. Enforced in RLS via
  -- app.parent_can_read().
  permissions      text[] not null default array['progress','projects','profile']::text[],
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  revoked_at       timestamptz,
  -- One link per (parent, learner). Prevents duplicate relationships.
  constraint uq_parent_learner unique (parent_user_id, learner_user_id),
  -- A parent cannot link to themselves.
  constraint chk_not_self check (parent_user_id <> learner_user_id)
);
alter table public.parent_learner_links enable row level security;
create index idx_links_parent  on public.parent_learner_links(parent_user_id) where status = 'active';
create index idx_links_learner on public.parent_learner_links(learner_user_id) where status = 'active';
create trigger trg_links_updated
  before update on public.parent_learner_links
  for each row execute function app.set_updated_at();

-- Invitations. The raw token is returned to the inviter ONCE and never stored;
-- only its SHA-256 hash is persisted, so a DB read cannot reveal a usable token
-- (defeats enumeration/guessing of stored values). Single-use via consumed_at.
create type app.invite_direction as enum ('parent_invites_learner', 'learner_invites_parent');

create table public.relationship_invitations (
  id              uuid primary key default gen_random_uuid(),
  token_hash      bytea not null unique,          -- sha256(token); token never stored
  direction       app.invite_direction not null,
  -- The account that created the invite (always the authenticated inviter).
  inviter_user_id uuid not null references auth.users(id) on delete cascade,
  -- Optional intended target email (checked on accept). Not an account id, so a
  -- guessed id cannot be linked.
  target_email    citext,
  permissions     text[] not null default array['progress','projects','profile']::text[],
  expires_at      timestamptz not null,
  consumed_at     timestamptz,                    -- set on successful accept (single-use)
  consumed_by     uuid references auth.users(id),
  revoked_at      timestamptz,
  created_at      timestamptz not null default now(),
  constraint chk_expiry_future check (expires_at > created_at)
);
alter table public.relationship_invitations enable row level security;
create index idx_invites_inviter on public.relationship_invitations(inviter_user_id, created_at desc);
create index idx_invites_open on public.relationship_invitations(expires_at)
  where consumed_at is null and revoked_at is null;
