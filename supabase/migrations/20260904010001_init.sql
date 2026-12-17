-- ---------------------------------------------------------------------------
-- 0001 — Extensions, app schema, shared helpers.
--
-- Nova multi-user backend (Supabase Postgres). These migrations are written to
-- run on a real Supabase project (the `auth` schema, roles anon/authenticated/
-- service_role, and auth.uid() already exist there). They are also runnable on
-- a vanilla local Postgres for RLS testing after supabase/tests/00_local_shim.sql
-- creates a Supabase-compatible `auth` shim.
--
-- Safety convention: every application table ENABLES row level security in the
-- migration that creates it. RLS-on with no policy denies all access, so a table
-- is never readable without an explicit, reviewed policy (added in 0007).
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;   -- gen_random_uuid(), digest()
create extension if not exists citext;     -- case-insensitive email

-- Namespace for Nova's own helper functions (kept out of public).
create schema if not exists app;

-- Standard updated_at maintenance. SECURITY INVOKER; locked search_path.
create or replace function app.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

comment on function app.set_updated_at() is
  'Trigger fn: stamps updated_at on write. search_path locked to prevent hijack.';
