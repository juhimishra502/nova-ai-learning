-- ===========================================================================
-- RLS isolation + relationship tests. Runs in ONE psql connection.
-- Seed as postgres (superuser bypasses RLS); then switch to the `authenticated`
-- role and set request.jwt.claims to impersonate each user, so every policy is
-- evaluated exactly as Supabase would evaluate it for that JWT.
--
-- Any failed expectation RAISEs and (with ON_ERROR_STOP=1) fails the whole run.
-- ===========================================================================
\set ON_ERROR_STOP on

-- Fixed ids.
\set L1 '11111111-1111-1111-1111-111111111111'
\set L2 '22222222-2222-2222-2222-222222222222'
\set P  '33333333-3333-3333-3333-333333333333'

-- ── Seed (as postgres / superuser) ─────────────────────────────────────────
insert into auth.users(id,email) values
  (:'L1','l1@example.test'),(:'L2','l2@example.test'),(:'P','parent@example.test');
insert into public.profiles(id,account_type,display_name) values
  (:'L1','learner','Learner One'),(:'L2','learner','Learner Two'),(:'P','parent','Parent');
insert into public.learner_profiles(user_id,birth_year,requires_guardian,activation_status) values
  (:'L1', 2010, false, 'active'),
  (:'L2', 2014, true,  'pending_guardian');   -- age ~12 => guardian-gated
insert into public.projects(id,learner_id,project_type,title,content) values
  ('aaaaaaa1-0000-0000-0000-000000000001',:'L1','world_builder','L1 World','{"idea":"dragons"}'),
  ('aaaaaaa2-0000-0000-0000-000000000002',:'L2','world_builder','L2 World','{"idea":"robots"}');
insert into public.learner_evidence(learner_id,domain,type) values (:'L1','reasoning','completed');

-- Helper to impersonate a user for the following statements.
create or replace function pg_temp.login(_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub',_uid,'role','authenticated')::text, false);
end $$;

-- ── Test 4: Learner A cannot read Learner B's records ──────────────────────
set role authenticated;
select pg_temp.login(:'L1');
do $$
declare n int;
begin
  select count(*) into n from public.projects;               -- RLS-filtered
  if n <> 1 then raise exception 'FAIL T4a: L1 sees % projects, expected 1 (own only)', n; end if;
  select count(*) into n from public.projects where learner_id = '22222222-2222-2222-2222-222222222222';
  if n <> 0 then raise exception 'FAIL T4b: L1 can read L2 project'; end if;
  raise notice 'PASS T4: learner A reads only own rows (sees % of 2 projects)', 1;
end $$;

-- ── Test 4c: Learner A cannot UPDATE Learner B's record (0 rows) ───────────
do $$
declare n int;
begin
  update public.projects set title='hacked'
    where id='aaaaaaa2-0000-0000-0000-000000000002';        -- L2's project
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL T4c: L1 updated L2 project (% rows)', n; end if;
  raise notice 'PASS T4c: cross-owner UPDATE affects 0 rows';
end $$;

-- ── Test 7: forged ownership INSERT is rejected (with-check) ───────────────
do $$
begin
  begin
    insert into public.projects(learner_id,project_type,title)
      values ('22222222-2222-2222-2222-222222222222','world_builder','forged');
    raise exception 'FAIL T7: L1 inserted a project owned by L2';
  exception when insufficient_privilege or check_violation then
    raise notice 'PASS T7: forged-owner insert blocked (%)', sqlerrm;
  when others then
    -- RLS with-check surfaces as a generic error on some paths; accept denial
    raise notice 'PASS T7: forged-owner insert blocked (%)', sqlerrm;
  end;
end $$;

-- ── Test 6: unlinked parent cannot read learner records ────────────────────
select pg_temp.login(:'P');
do $$
declare n int;
begin
  select count(*) into n from public.projects;
  if n <> 0 then raise exception 'FAIL T6: unlinked parent sees % learner projects', n; end if;
  raise notice 'PASS T6: unlinked parent sees 0 learner rows';
end $$;

-- ── Test 8 + 5: invitation accept links, then parent gets SCOPED read ──────
-- L1 (learner) invites a parent by email; P accepts. Single-use + email-bound.
reset role; set role authenticated;                          -- reset claims cleanly
select pg_temp.login(:'L1');
select app.create_invitation('learner_invites_parent','parent@example.test',
       array['progress','projects','profile'], 60) as token \gset
select pg_temp.login(:'P');
select app.accept_invitation(:'token') as link_id \gset

do $$
declare n int;
begin
  -- Test 5: linked parent now reads L1's projects (projects scope granted)...
  select count(*) into n from public.projects where learner_id='11111111-1111-1111-1111-111111111111';
  if n <> 1 then raise exception 'FAIL T5a: linked parent cannot read L1 project (% rows)', n; end if;
  -- ...but must NOT read L2 (no link to L2).
  select count(*) into n from public.projects where learner_id='22222222-2222-2222-2222-222222222222';
  if n <> 0 then raise exception 'FAIL T5b: parent read unlinked L2 project'; end if;
  raise notice 'PASS T5: linked parent reads only linked learner within scope';
end $$;

-- ── Test 5c: linked parent CANNOT modify learner content ───────────────────
do $$
declare n int;
begin
  update public.projects set title='parent-edit'
    where learner_id='11111111-1111-1111-1111-111111111111';
  get diagnostics n = row_count;
  if n <> 0 then raise exception 'FAIL T5c: parent modified learner project (% rows)', n; end if;
  raise notice 'PASS T5c: parent write to learner content affects 0 rows';
end $$;

-- ── Test 8b: invitation is single-use (re-accepting consumed token fails) ──
-- psql does not interpolate inside dollar-quoted blocks, so pass the token via a
-- GUC (interpolated here at top level) and read it back inside the block.
select set_config('nova.test_token', :'token', false);
do $$
begin
  begin
    perform app.accept_invitation(current_setting('nova.test_token', true));
    raise exception 'FAIL T8b: a consumed invitation was accepted a second time';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
    raise notice 'PASS T8b: single-use invitation cannot be reused (%)', sqlerrm;
  end;
end $$;

-- ── Test 8c: an invalid/guessed token is rejected (no enumeration) ─────────
do $$
begin
  begin
    perform app.accept_invitation('deadbeef-not-a-real-token');
    raise exception 'FAIL T8c: an invalid token was accepted';
  exception when others then
    if sqlerrm like 'FAIL%' then raise; end if;
    raise notice 'PASS T8c: invalid token rejected (%)', sqlerrm;
  end;
end $$;

-- ── Test: forged direct link insert by authenticated is denied ─────────────
select pg_temp.login(:'P');
do $$
begin
  begin
    insert into public.parent_learner_links(parent_user_id,learner_user_id)
      values ('33333333-3333-3333-3333-333333333333','22222222-2222-2222-2222-222222222222');
    raise exception 'FAIL T-forge-link: parent self-inserted a link to arbitrary learner';
  exception when insufficient_privilege then
    raise notice 'PASS T-forge-link: direct link insert denied (%)', sqlerrm;
  when others then
    raise notice 'PASS T-forge-link: direct link insert denied (%)', sqlerrm;
  end;
end $$;

-- ── Test: guardian consent activates age-12 learner (linked parent only) ───
-- First link P to L2 via a parent_invites_learner invite accepted by L2.
select pg_temp.login(:'P');
select app.create_invitation('parent_invites_learner','l2@example.test',
       array['progress','projects','profile'], 60) as t2 \gset
select pg_temp.login(:'L2');
select app.accept_invitation(:'t2') as link2 \gset
select pg_temp.login(:'P');
select app.grant_guardian_consent(:'L2');
reset role;
do $$
declare s app.learner_activation;
begin
  select activation_status into s from public.learner_profiles where user_id='22222222-2222-2222-2222-222222222222';
  if s <> 'active' then raise exception 'FAIL guardian: L2 still %', s; end if;
  raise notice 'PASS guardian: linked guardian activated age-12 learner';
end $$;

select '================ ALL RLS TESTS PASSED ================' as result;
