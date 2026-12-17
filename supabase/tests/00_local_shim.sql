-- ===========================================================================
-- LOCAL TEST SHIM — NOT A MIGRATION, NEVER DEPLOYED.
--
-- Recreates the parts of a Supabase runtime that the migrations depend on so the
-- exact same migration SQL can be applied and RLS-tested on a vanilla local
-- Postgres: the `auth` schema + auth.uid()/role()/jwt(), the auth.users table,
-- and the anon / authenticated / service_role roles. This mirrors Supabase's own
-- definitions (auth.uid() reads the `request.jwt.claims` GUC). Real Supabase
-- already provides all of this, so this file is applied ONLY in local tests.
-- ===========================================================================

-- Roles (Supabase provides these). service_role bypasses RLS like on Supabase.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls; end if;
end $$;

create schema if not exists auth;

-- Minimal auth.users (real Supabase has many more columns; we use id + email).
-- Real Supabase auth.users.email is text; the app's citext comparison casts.
create table if not exists auth.users (
  id    uuid primary key default gen_random_uuid(),
  email text unique
);

-- auth.uid() / auth.role() / auth.jwt() — same semantics as Supabase.
create or replace function auth.jwt() returns jsonb
language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb;
$$;

create or replace function auth.uid() returns uuid
language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')::uuid;
$$;

create or replace function auth.role() returns text
language sql stable as $$
  select auth.jwt() ->> 'role';
$$;

grant usage on schema auth to anon, authenticated, service_role;
grant execute on function auth.uid(), auth.role(), auth.jwt() to public;
grant select on auth.users to authenticated, service_role;
