-- ---------------------------------------------------------------------------
-- 0007 — RLS policies, ownership helpers, and privileged RPCs.
--
-- Access matrix enforced here (rows, by authenticated identity auth.uid()):
--   anon                : no access to any application table.
--   authenticated learner: full CRUD on their OWN rows (learner_id = auth.uid()).
--   linked parent        : SELECT on a linked learner's rows ONLY for the scopes
--                          granted on the active link (progress / projects /
--                          profile). Never write to learner content.
--   unlinked parent      : no access to learner rows.
--   service_role         : bypasses RLS (trusted server: import, AI accounting).
--
-- Links and invitations are NEVER written directly by the browser — they are
-- created/consumed by the SECURITY DEFINER RPCs below, so an attacker cannot
-- insert a link to an arbitrary account id.
-- ---------------------------------------------------------------------------

-- ── Ownership helpers ──────────────────────────────────────────────────────
-- SECURITY DEFINER + empty search_path: they read parent_learner_links WITHOUT
-- re-triggering that table's RLS (prevents recursive policy evaluation) while
-- staying safe from search_path hijack. They only ever answer questions about
-- the CURRENT auth.uid(), so they cannot be used to probe other users.

create or replace function app.is_active_link(_parent uuid, _learner uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.parent_learner_links l
    where l.parent_user_id = _parent
      and l.learner_user_id = _learner
      and l.status = 'active'
  );
$$;

create or replace function app.parent_can_read(_learner uuid, _perm text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.parent_learner_links l
    where l.parent_user_id = auth.uid()
      and l.learner_user_id = _learner
      and l.status = 'active'
      and _perm = any (l.permissions)
  );
$$;

revoke execute on function app.is_active_link(uuid, uuid) from public;
revoke execute on function app.parent_can_read(uuid, text) from public;
grant  execute on function app.is_active_link(uuid, uuid) to authenticated;
grant  execute on function app.parent_can_read(uuid, text) to authenticated;

-- ── Table privileges (RLS still gates every row) ───────────────────────────
grant usage on schema public, app to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
-- anon gets nothing on application tables.

-- ── profiles ───────────────────────────────────────────────────────────────
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or app.parent_can_read(id, 'profile'));
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- ── learner_profiles ───────────────────────────────────────────────────────
create policy lp_select on public.learner_profiles for select to authenticated
  using (user_id = auth.uid() or app.parent_can_read(user_id, 'profile'));
create policy lp_insert on public.learner_profiles for insert to authenticated
  with check (user_id = auth.uid());
create policy lp_update on public.learner_profiles for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ── learner_preferences ────────────────────────────────────────────────────
create policy prefs_select on public.learner_preferences for select to authenticated
  using (learner_id = auth.uid() or app.parent_can_read(learner_id, 'profile'));
create policy prefs_ins on public.learner_preferences for insert to authenticated
  with check (learner_id = auth.uid());
create policy prefs_upd on public.learner_preferences for update to authenticated
  using (learner_id = auth.uid()) with check (learner_id = auth.uid());

-- ── consent_records (append-only; revoke via update by grantor) ────────────
create policy consent_select on public.consent_records for select to authenticated
  using (learner_id = auth.uid() or granted_by = auth.uid()
         or app.parent_can_read(learner_id, 'profile'));
create policy consent_insert on public.consent_records for insert to authenticated
  with check (granted_by = auth.uid()
              and (learner_id = auth.uid() or app.is_active_link(auth.uid(), learner_id)));
create policy consent_update on public.consent_records for update to authenticated
  using (granted_by = auth.uid()) with check (granted_by = auth.uid());

-- ── parent_learner_links (SELECT for parties; writes via RPC/service only) ──
create policy links_select on public.parent_learner_links for select to authenticated
  using (parent_user_id = auth.uid() or learner_user_id = auth.uid());
-- No insert/update/delete policy => direct writes denied for authenticated.

-- ── relationship_invitations (inviter reads own; writes via RPC only) ──────
create policy invites_select on public.relationship_invitations for select to authenticated
  using (inviter_user_id = auth.uid());

-- ── project_types (read-only lookup for authed) ────────────────────────────
create policy ptypes_select on public.project_types for select to authenticated
  using (true);

-- ── projects ───────────────────────────────────────────────────────────────
create policy projects_select on public.projects for select to authenticated
  using (learner_id = auth.uid() or app.parent_can_read(learner_id, 'projects'));
create policy projects_insert on public.projects for insert to authenticated
  with check (learner_id = auth.uid());
create policy projects_update on public.projects for update to authenticated
  using (learner_id = auth.uid()) with check (learner_id = auth.uid());
create policy projects_delete on public.projects for delete to authenticated
  using (learner_id = auth.uid());

-- ── mission_attempts ───────────────────────────────────────────────────────
create policy attempts_select on public.mission_attempts for select to authenticated
  using (learner_id = auth.uid() or app.parent_can_read(learner_id, 'progress'));
create policy attempts_cud on public.mission_attempts for all to authenticated
  using (learner_id = auth.uid()) with check (learner_id = auth.uid());

-- ── mission_artifacts ──────────────────────────────────────────────────────
create policy artifacts_select on public.mission_artifacts for select to authenticated
  using (learner_id = auth.uid() or app.parent_can_read(learner_id, 'progress'));
create policy artifacts_cud on public.mission_artifacts for all to authenticated
  using (learner_id = auth.uid()) with check (learner_id = auth.uid());

-- ── learner_evidence (append-only: select + insert only) ───────────────────
create policy evidence_select on public.learner_evidence for select to authenticated
  using (learner_id = auth.uid() or app.parent_can_read(learner_id, 'progress'));
create policy evidence_insert on public.learner_evidence for insert to authenticated
  with check (learner_id = auth.uid());

-- ── curriculum_evidence (append-only) ──────────────────────────────────────
create policy curr_select on public.curriculum_evidence for select to authenticated
  using (learner_id = auth.uid() or app.parent_can_read(learner_id, 'progress'));
create policy curr_insert on public.curriculum_evidence for insert to authenticated
  with check (learner_id = auth.uid());

-- ── learner_goals ──────────────────────────────────────────────────────────
create policy goals_select on public.learner_goals for select to authenticated
  using (learner_id = auth.uid() or app.parent_can_read(learner_id, 'progress'));
create policy goals_cud on public.learner_goals for all to authenticated
  using (learner_id = auth.uid()) with check (learner_id = auth.uid());

-- ── user_feedback (own only) ───────────────────────────────────────────────
create policy feedback_select on public.user_feedback for select to authenticated
  using (author_id = auth.uid());
create policy feedback_insert on public.user_feedback for insert to authenticated
  with check (author_id = auth.uid());
create policy feedback_delete on public.user_feedback for delete to authenticated
  using (author_id = auth.uid());

-- ── ai usage / import (SELECT own; writes via RPC/service role) ────────────
create policy ai_counters_select on public.ai_usage_counters for select to authenticated
  using (user_id = auth.uid());
create policy ai_events_select on public.ai_usage_events for select to authenticated
  using (user_id = auth.uid());
create policy import_select on public.import_records for select to authenticated
  using (user_id = auth.uid());
-- security_events: no authenticated policy => service-role/admin only.

-- ===========================================================================
-- Privileged RPCs. All SECURITY DEFINER with empty search_path. Execute is
-- revoked from public and granted only to authenticated.
-- ===========================================================================

-- Create an invitation; returns the RAW token ONCE (only its hash is stored).
create or replace function app.create_invitation(
  _direction    text,
  _target_email text,
  _permissions  text[],
  _ttl_minutes  int default 1440
) returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  _token text;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if _direction not in ('parent_invites_learner','learner_invites_parent') then
    raise exception 'invalid direction';
  end if;
  _token := encode(public.gen_random_bytes(32), 'hex');
  insert into public.relationship_invitations(
    token_hash, direction, inviter_user_id, target_email, permissions, expires_at
  ) values (
    public.digest(_token, 'sha256'),
    _direction::app.invite_direction,
    auth.uid(),
    nullif(_target_email, '')::public.citext,
    coalesce(_permissions, array['progress','projects','profile']::text[]),
    now() + make_interval(mins => greatest(_ttl_minutes, 1))
  );
  return _token;
end;
$$;

-- Accept an invitation by presenting the raw token. Enforces single-use,
-- expiry, target-email match, no-self-link, and that the learner side is a
-- real learner account. Creates/reactivates the link. Returns the link id.
create or replace function app.accept_invitation(_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  _inv   public.relationship_invitations%rowtype;
  _me    uuid := auth.uid();
  _email public.citext;
  _parent uuid;
  _learner uuid;
  _link_id uuid;
begin
  if _me is null then raise exception 'not authenticated'; end if;

  select * into _inv
  from public.relationship_invitations
  where token_hash = public.digest(_token, 'sha256')
    and consumed_at is null and revoked_at is null and expires_at > now()
  for update;

  if not found then
    raise exception 'invalid or expired invitation';   -- generic; no enumeration
  end if;

  if _inv.inviter_user_id = _me then
    raise exception 'cannot accept your own invitation';
  end if;

  if _inv.target_email is not null then
    select email into _email from auth.users where id = _me;
    if _email is null or _email <> _inv.target_email then
      raise exception 'invalid or expired invitation';  -- same generic message
    end if;
  end if;

  if _inv.direction = 'parent_invites_learner' then
    _parent := _inv.inviter_user_id; _learner := _me;
  else
    _parent := _me; _learner := _inv.inviter_user_id;
  end if;

  if _parent = _learner then raise exception 'cannot link to self'; end if;

  -- The learner side must actually be a learner account.
  if not exists (select 1 from public.learner_profiles where user_id = _learner) then
    raise exception 'invalid or expired invitation';
  end if;

  insert into public.parent_learner_links(parent_user_id, learner_user_id, permissions)
  values (_parent, _learner, _inv.permissions)
  on conflict (parent_user_id, learner_user_id)
    do update set status = 'active', revoked_at = null, permissions = excluded.permissions
  returning id into _link_id;

  update public.relationship_invitations
    set consumed_at = now(), consumed_by = _me
    where id = _inv.id;

  return _link_id;
end;
$$;

-- Either party revokes a link.
create or replace function app.revoke_link(_link_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  update public.parent_learner_links
    set status = 'revoked', revoked_at = now()
    where id = _link_id
      and (parent_user_id = auth.uid() or learner_user_id = auth.uid());
  if not found then raise exception 'link not found'; end if;
end;
$$;

-- Atomic AI usage increment for the current window; returns the new count so
-- the caller can enforce a persistent, multi-instance-safe rate limit.
create or replace function app.increment_ai_usage(_window timestamptz)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare _c int;
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  insert into public.ai_usage_counters(user_id, window_start, count)
  values (auth.uid(), _window, 1)
  on conflict (user_id, window_start)
    do update set count = public.ai_usage_counters.count + 1, updated_at = now()
  returning count into _c;
  return _c;
end;
$$;

-- A linked guardian records consent and activates an age-12 learner account.
create or replace function app.grant_guardian_consent(_learner uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'not authenticated'; end if;
  if not app.is_active_link(auth.uid(), _learner) then
    raise exception 'not a linked guardian';
  end if;
  insert into public.consent_records(learner_id, granted_by, kind, granted)
  values (_learner, auth.uid(), 'guardian_activation', true);
  update public.learner_profiles
    set activation_status = 'active'
    where user_id = _learner and requires_guardian;
end;
$$;

revoke execute on function app.create_invitation(text, text, text[], int) from public;
revoke execute on function app.accept_invitation(text) from public;
revoke execute on function app.revoke_link(uuid) from public;
revoke execute on function app.increment_ai_usage(timestamptz) from public;
revoke execute on function app.grant_guardian_consent(uuid) from public;
grant execute on function app.create_invitation(text, text, text[], int) to authenticated;
grant execute on function app.accept_invitation(text) to authenticated;
grant execute on function app.revoke_link(uuid) to authenticated;
grant execute on function app.increment_ai_usage(timestamptz) to authenticated;
grant execute on function app.grant_guardian_consent(uuid) to authenticated;
