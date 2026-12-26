-- The Last Human — Supabase Postgres schema, RPC functions, and RLS.
--
-- Conventions:
--   * IDs are UUIDs (gen_random_uuid()).
--   * All timestamps are server-authoritative UTC epoch milliseconds (bigint).
--   * Tables are private: RLS is enabled with no policies and direct table
--     privileges are revoked from anon/authenticated. The browser talks only
--     to the SECURITY DEFINER RPC functions at the bottom of this file.
--   * Identity comes from Supabase anonymous auth (auth.uid()); joining is the
--     only action that creates an anonymous session.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete set null,
  display_name text check (
    display_name is null
    or (
      char_length(btrim(display_name)) between 1 and 60
      and display_name = btrim(display_name)
    )
  ),
  country_code text check (
    country_code is null
    or (
      char_length(country_code) = 2
      and country_code = upper(country_code)
      and country_code ~ '^[A-Z]{2}$'
    )
  ),
  x_handle text check (
    x_handle is null
    or (
      char_length(x_handle) between 1 and 15
      and x_handle ~ '^[A-Za-z0-9_]+$'
    )
  ),
  created_at bigint not null check (created_at >= 0),
  updated_at bigint not null check (updated_at >= created_at),
  deleted_at bigint check (deleted_at is null or deleted_at >= created_at),
  check (
    deleted_at is null
    or (display_name is null and country_code is null and x_handle is null)
  )
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (char_length(btrim(slug)) between 1 and 80),
  year integer not null check (year between 2020 and 9999),
  edition_label text not null check (char_length(btrim(edition_label)) between 1 and 80),
  kind text not null check (kind in ('official', 'experimental', 'beta')),
  status text not null check (
    status in (
      'draft',
      'registration_open',
      'registration_closed',
      'active',
      'completed',
      'cancelled'
    )
  ),
  registration_opens_at bigint not null check (registration_opens_at >= 0),
  registration_closes_at bigint not null check (registration_closes_at >= 0),
  starts_at bigint not null check (starts_at >= 0),
  ends_at bigint not null check (ends_at > starts_at),
  is_public boolean not null default false,
  cancelled_at bigint,
  created_at bigint not null check (created_at >= 0),
  updated_at bigint not null check (updated_at >= created_at),
  check (registration_opens_at < registration_closes_at),
  check (registration_closes_at <= starts_at),
  check (
    (status = 'cancelled' and cancelled_at is not null)
    or (status <> 'cancelled' and cancelled_at is null)
  ),
  check (cancelled_at is null or cancelled_at >= created_at)
);

-- At most one non-cancelled official edition per year.
create unique index seasons_one_official_per_year
  on public.seasons (year)
  where kind = 'official' and status <> 'cancelled';

create index seasons_status_idx on public.seasons (status, starts_at);

create table public.season_human_id_counters (
  season_id uuid primary key references public.seasons (id) on delete cascade,
  last_number integer not null check (last_number >= 1),
  updated_at bigint not null check (updated_at >= 0)
);

create table public.survival_rounds (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  round_number integer not null check (round_number between 1 and 7),
  opens_at bigint not null check (opens_at >= 0),
  closes_at bigint not null,
  status text not null default 'scheduled' check (
    status in ('scheduled', 'open', 'closed', 'finalized', 'cancelled')
  ),
  finalized_at bigint,
  created_at bigint not null check (created_at >= 0),
  updated_at bigint not null check (updated_at >= created_at),
  check (opens_at < closes_at),
  check (
    (status = 'finalized' and finalized_at is not null)
    or (status <> 'finalized' and finalized_at is null)
  ),
  check (finalized_at is null or finalized_at >= opens_at),
  unique (season_id, round_number),
  unique (id, season_id),
  unique (id, season_id, round_number)
);

create index survival_rounds_due_idx on public.survival_rounds (status, closes_at);

create table public.season_participants (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete restrict,
  human_number integer not null check (human_number >= 1),
  status text not null default 'alive' check (
    status in ('alive', 'eliminated', 'survivor')
  ),
  survived_count integer not null default 0 check (survived_count between 0 and 7),
  registered_at bigint not null check (registered_at >= 0),
  eliminated_at bigint,
  eliminated_round integer check (eliminated_round is null or eliminated_round between 1 and 7),
  updated_at bigint not null check (updated_at >= registered_at),
  check (
    (
      status = 'alive'
      and eliminated_at is null
      and eliminated_round is null
      and survived_count between 0 and 6
    )
    or (
      status = 'eliminated'
      and eliminated_at is not null
      and eliminated_at >= registered_at
      and eliminated_round is not null
      and survived_count = eliminated_round - 1
    )
    or (
      status = 'survivor'
      and eliminated_at is null
      and eliminated_round is null
      and survived_count = 7
    )
  ),
  unique (season_id, profile_id),
  unique (season_id, human_number),
  unique (id, season_id)
);

create index season_participants_status_idx on public.season_participants (season_id, status);
create index season_participants_profile_idx on public.season_participants (profile_id);

create table public.check_ins (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null,
  round_id uuid not null,
  participant_id uuid not null,
  round_number integer not null check (round_number between 1 and 7),
  checked_in_at bigint not null check (checked_in_at >= 0),
  unique (participant_id, round_id),
  foreign key (participant_id, season_id)
    references public.season_participants (id, season_id) on delete cascade,
  foreign key (round_id, season_id, round_number)
    references public.survival_rounds (id, season_id, round_number) on delete cascade
);

create index check_ins_round_idx on public.check_ins (round_id, participant_id);
create index check_ins_participant_idx on public.check_ins (participant_id, checked_in_at);

create table public.eliminations (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null unique,
  season_id uuid not null,
  round_id uuid not null,
  round_number integer not null check (round_number between 1 and 7),
  eliminated_at bigint not null check (eliminated_at >= 0),
  reason text not null default 'missed_check_in' check (reason = 'missed_check_in'),
  foreign key (participant_id, season_id)
    references public.season_participants (id, season_id) on delete cascade,
  foreign key (round_id, season_id, round_number)
    references public.survival_rounds (id, season_id, round_number) on delete cascade
);

create index eliminations_round_idx on public.eliminations (round_id, participant_id);

create table public.round_finalizations (
  round_id uuid primary key,
  season_id uuid not null,
  status text not null default 'pending' check (
    status in ('pending', 'running', 'failed', 'completed')
  ),
  attempt_count integer not null default 0 check (attempt_count >= 0),
  claim_token uuid,
  claimed_at bigint,
  lease_expires_at bigint,
  completed_at bigint,
  last_error text check (last_error is null or char_length(last_error) <= 500),
  updated_at bigint not null check (updated_at >= 0),
  check (
    (
      status = 'pending'
      and attempt_count = 0
      and claim_token is null
      and claimed_at is null
      and lease_expires_at is null
      and completed_at is null
    )
    or (
      status = 'running'
      and attempt_count >= 1
      and claim_token is not null
      and claimed_at is not null
      and lease_expires_at is not null
      and lease_expires_at >= claimed_at
      and completed_at is null
    )
    or (
      status = 'failed'
      and attempt_count >= 1
      and claim_token is not null
      and claimed_at is not null
      and lease_expires_at is not null
      and lease_expires_at >= claimed_at
      and completed_at is null
      and last_error is not null
    )
    or (
      status = 'completed'
      and attempt_count >= 1
      and claim_token is not null
      and claimed_at is not null
      and lease_expires_at is not null
      and lease_expires_at >= claimed_at
      and completed_at is not null
      and completed_at >= claimed_at
    )
  ),
  foreign key (round_id, season_id)
    references public.survival_rounds (id, season_id) on delete cascade
);

create index round_finalizations_claim_idx on public.round_finalizations (status, lease_expires_at);

create table public.outage_grace_periods (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null,
  season_id uuid not null,
  starts_at bigint not null check (starts_at >= 0),
  ends_at bigint not null,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  approved_by text not null check (char_length(btrim(approved_by)) between 1 and 120),
  approved_at bigint not null check (approved_at >= 0),
  disclosed_at bigint not null check (disclosed_at >= approved_at),
  created_at bigint not null check (created_at >= approved_at),
  check (starts_at < ends_at),
  foreign key (round_id, season_id)
    references public.survival_rounds (id, season_id) on delete cascade
);

create index outage_grace_periods_round_idx on public.outage_grace_periods (round_id, ends_at);

create table public.season_results (
  season_id uuid primary key references public.seasons (id) on delete cascade,
  total_registered bigint not null check (total_registered >= 0),
  total_survivors bigint not null check (total_survivors >= 0),
  total_eliminated bigint not null check (total_eliminated >= 0),
  survival_rate_bps integer not null check (survival_rate_bps between 0 and 10000),
  finalized_at bigint not null check (finalized_at >= 0),
  published_at bigint,
  check (total_registered = total_survivors + total_eliminated),
  check (total_survivors <= total_registered),
  check (published_at is null or published_at >= finalized_at),
  check (
    survival_rate_bps = case
      when total_registered = 0 then 0
      else ((total_survivors * 10000 + total_registered / 2) / total_registered)::integer
    end
  )
);

create table public.audit_events (
  id uuid primary key default gen_random_uuid(),
  occurred_at bigint not null check (occurred_at >= 0),
  actor_type text not null check (
    actor_type in ('system', 'admin', 'participant', 'oauth')
  ),
  actor_id text,
  action text not null check (char_length(btrim(action)) between 1 and 100),
  target_type text not null check (char_length(btrim(target_type)) between 1 and 60),
  target_id text,
  season_id uuid references public.seasons (id) on delete set null,
  metadata_json jsonb,
  check (actor_type <> 'admin' or actor_id is not null)
);

create index audit_events_time_idx on public.audit_events (occurred_at);
create index audit_events_season_idx on public.audit_events (season_id, occurred_at);
create index audit_events_target_idx on public.audit_events (target_type, target_id);

-- Effective round deadlines = original deadline plus approved grace windows.
create view public.round_effective_deadlines as
select
  r.id as round_id,
  r.season_id,
  r.round_number,
  r.opens_at,
  r.closes_at,
  greatest(
    r.closes_at,
    coalesce(
      (select max(g.ends_at) from public.outage_grace_periods g where g.round_id = r.id),
      r.closes_at
    )
  ) as effective_closes_at
from public.survival_rounds r;

-- ---------------------------------------------------------------------------
-- Append-only / guard triggers
-- ---------------------------------------------------------------------------

create function public._guard_grace_period_insert() returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1 from public.survival_rounds r
    where r.id = new.round_id
      and r.season_id = new.season_id
      and r.status in ('scheduled', 'open')
      and r.finalized_at is null
  ) then
    raise exception 'grace period requires an existing unfinalized round';
  end if;

  if exists (
    select 1 from public.survival_rounds r
    where r.id = new.round_id
      and r.season_id = new.season_id
      and new.approved_at > r.closes_at
  ) then
    raise exception 'grace period cannot reopen an expired round window';
  end if;

  return new;
end;
$$;

create trigger outage_grace_periods_guard_insert
  before insert on public.outage_grace_periods
  for each row execute function public._guard_grace_period_insert();

create function public._reject_mutation() returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  raise exception '% rows are append-only', tg_table_name;
end;
$$;

create trigger outage_grace_periods_no_update
  before update on public.outage_grace_periods
  for each row execute function public._reject_mutation();

create trigger outage_grace_periods_no_delete
  before delete on public.outage_grace_periods
  for each row execute function public._reject_mutation();

create trigger audit_events_no_update
  before update on public.audit_events
  for each row execute function public._reject_mutation();

create trigger audit_events_no_delete
  before delete on public.audit_events
  for each row execute function public._reject_mutation();

-- ---------------------------------------------------------------------------
-- Internal helpers
-- ---------------------------------------------------------------------------

create function public._now_ms() returns bigint
language sql
set search_path = public, pg_temp
as $$
  select floor(extract(epoch from clock_timestamp()) * 1000)::bigint;
$$;

create function public._get_playable_edition() returns public.seasons
language sql
set search_path = public, pg_temp
as $$
  select *
    from public.seasons
   where status <> 'cancelled'
   order by
     case status
       when 'registration_open' then 0
       when 'active' then 1
       when 'registration_closed' then 2
       when 'completed' then 3
       else 4
     end,
     created_at desc
   limit 1;
$$;

create function public._edition_json(e public.seasons) returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $$
  select case
    when e.id is null then null
    else jsonb_build_object(
      'id', e.id,
      'slug', e.slug,
      'year', e.year,
      'editionLabel', e.edition_label,
      'kind', e.kind,
      'status', e.status,
      'registrationOpensAt', e.registration_opens_at,
      'registrationClosesAt', e.registration_closes_at,
      'startsAt', e.starts_at,
      'endsAt', e.ends_at,
      'isPublic', e.is_public,
      'createdAt', e.created_at,
      'updatedAt', e.updated_at
    )
  end;
$$;

create function public._participant_json(p public.season_participants) returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $$
  select case
    when p.id is null then null
    else jsonb_build_object(
      'id', p.id,
      'seasonId', p.season_id,
      'profileId', p.profile_id,
      'humanNumber', p.human_number,
      'status', p.status,
      'survivedCount', p.survived_count,
      'registeredAt', p.registered_at,
      'eliminatedAt', p.eliminated_at,
      'eliminatedRound', p.eliminated_round,
      'updatedAt', p.updated_at
    )
  end;
$$;

create function public._profile_json(p public.profiles) returns jsonb
language sql
immutable
set search_path = public, pg_temp
as $$
  select case
    when p.id is null then null
    else jsonb_build_object(
      'id', p.id,
      'displayName', p.display_name,
      'countryCode', p.country_code,
      'xHandle', p.x_handle,
      'createdAt', p.created_at,
      'updatedAt', p.updated_at,
      'deletedAt', p.deleted_at
    )
  end;
$$;

create function public._counts_for_season(p_season_id uuid) returns jsonb
language sql
security definer
set search_path = public, pg_temp
as $$
  select jsonb_build_object(
    'totalRegistered', count(*),
    'alive', coalesce(sum(case when status = 'alive' then 1 else 0 end), 0),
    'eliminated', coalesce(sum(case when status = 'eliminated' then 1 else 0 end), 0),
    'survivors', coalesce(sum(case when status = 'survivor' then 1 else 0 end), 0)
  )
  from public.season_participants
  where season_id = p_season_id;
$$;

-- Creates (or fetches) the private profile linked to the current anonymous auth
-- user. Never creates a Supabase auth user itself.
create function public._ensure_profile() returns public.profiles
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_now bigint := public._now_ms();
  v_profile public.profiles;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = 'P0001';
  end if;

  insert into public.profiles (auth_user_id, created_at, updated_at)
  values (v_uid, v_now, v_now)
  on conflict (auth_user_id) do nothing;

  select * into v_profile from public.profiles where auth_user_id = v_uid;
  return v_profile;
end;
$$;

create function public._rounds_json(p_season_id uuid) returns jsonb
language sql
security definer
set search_path = public, pg_temp
as $$
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'seasonId', r.season_id,
        'roundNumber', r.round_number,
        'opensAt', r.opens_at,
        'closesAt', r.closes_at,
        'effectiveClosesAt', d.effective_closes_at,
        'status', r.status,
        'finalizedAt', r.finalized_at
      )
      order by r.round_number asc
    ),
    '[]'::jsonb
  )
  from public.survival_rounds r
  join public.round_effective_deadlines d on d.round_id = r.id
  where r.season_id = p_season_id;
$$;

-- Port of the D1 finalization service: finalizes every due round of one
-- season in order. Idempotent and safe to call lazily from any RPC.
create function public._finalize_due_rounds(p_season_id uuid) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now bigint := public._now_ms();
  v_round record;
  v_claim record;
  v_claim_token uuid;
  v_round_eliminated integer;
  v_survivors_this integer;
  v_total_eliminated integer := 0;
  v_finalized integer := 0;
  v_due integer := 0;
  v_next_id uuid;
  v_totals record;
begin
  for v_round in
    select
      r.id, r.season_id, r.round_number, r.opens_at, r.closes_at,
      r.status, r.finalized_at, d.effective_closes_at
    from public.survival_rounds r
    join public.round_effective_deadlines d on d.round_id = r.id
    where r.season_id = p_season_id
    order by r.round_number asc
  loop
    if v_round.status in ('finalized', 'cancelled') then
      continue;
    end if;
    if v_now < v_round.effective_closes_at then
      exit;
    end if;

    v_due := v_due + 1;

    -- Promote the round so the atomic claim can take it.
    update public.survival_rounds
       set status = 'closed', updated_at = v_now
     where id = v_round.id and status in ('scheduled', 'open');

    v_claim_token := gen_random_uuid();
    insert into public.round_finalizations (
      round_id, season_id, status, attempt_count, claim_token,
      claimed_at, lease_expires_at, completed_at, last_error, updated_at
    )
    select
      r.id, r.season_id, 'running', 1, v_claim_token,
      v_now, v_now + 300000, null, null, v_now
    from public.survival_rounds r
    where r.id = v_round.id
      and r.status in ('open', 'closed')
      and r.finalized_at is null
      and r.closes_at <= v_now
      and coalesce(
        (select max(g.ends_at) from public.outage_grace_periods g where g.round_id = r.id),
        r.closes_at
      ) <= v_now
    on conflict (round_id) do update set
      status = 'running',
      attempt_count = public.round_finalizations.attempt_count + 1,
      claim_token = excluded.claim_token,
      claimed_at = excluded.claimed_at,
      lease_expires_at = excluded.lease_expires_at,
      completed_at = null,
      last_error = null,
      updated_at = excluded.updated_at
    where public.round_finalizations.status in ('pending', 'failed')
       or (
         public.round_finalizations.status = 'running'
         and public.round_finalizations.lease_expires_at <= v_now
       )
    returning round_id, claim_token into v_claim;

    if v_claim.round_id is null then
      exit;
    end if;

    -- Eliminate alive participants who never checked in this round.
    select count(*) into v_round_eliminated
      from public.season_participants p
     where p.season_id = p_season_id
       and p.status = 'alive'
       and not exists (
         select 1 from public.check_ins c
          where c.participant_id = p.id and c.round_id = v_round.id
       );

    insert into public.eliminations (
      id, participant_id, season_id, round_id, round_number, eliminated_at, reason
    )
    select gen_random_uuid(), p.id, p_season_id, v_round.id, v_round.round_number, v_now, 'missed_check_in'
      from public.season_participants p
     where p.season_id = p_season_id
       and p.status = 'alive'
       and not exists (
         select 1 from public.check_ins c
          where c.participant_id = p.id and c.round_id = v_round.id
       )
    on conflict (participant_id) do nothing;

    update public.season_participants p
       set status = 'eliminated',
           survived_count = v_round.round_number - 1,
           eliminated_at = v_now,
           eliminated_round = v_round.round_number,
           updated_at = v_now
     where p.season_id = p_season_id
       and p.status = 'alive'
       and not exists (
         select 1 from public.check_ins c
          where c.participant_id = p.id and c.round_id = v_round.id
       );

    v_survivors_this := 0;
    if v_round.round_number = 7 then
      update public.season_participants p
         set status = 'survivor', survived_count = 7, updated_at = v_now
       where p.season_id = p_season_id
         and p.status = 'alive'
         and exists (
           select 1 from public.check_ins c
            where c.participant_id = p.id and c.round_id = v_round.id
         );
      get diagnostics v_survivors_this = row_count;
    else
      update public.season_participants p
         set survived_count = v_round.round_number, updated_at = v_now
       where p.season_id = p_season_id
         and p.status = 'alive'
         and exists (
           select 1 from public.check_ins c
            where c.participant_id = p.id and c.round_id = v_round.id
         );
    end if;

    update public.round_finalizations
       set status = 'completed', completed_at = v_now, updated_at = v_now
     where round_id = v_round.id
       and claim_token = v_claim.claim_token
       and status = 'running';

    update public.survival_rounds
       set status = 'finalized', finalized_at = v_now, updated_at = v_now
     where id = v_round.id and status in ('open', 'closed', 'scheduled');

    select r.id into v_next_id
      from public.survival_rounds r
     where r.season_id = p_season_id
       and r.round_number = v_round.round_number + 1;
    if v_next_id is not null then
      update public.survival_rounds
         set status = 'open', updated_at = v_now
       where id = v_next_id and status = 'scheduled';
    end if;

    if v_round.round_number = 7 then
      select
        count(*) as total,
        coalesce(sum(case when status = 'survivor' then 1 else 0 end), 0) as survivors,
        coalesce(sum(case when status = 'eliminated' then 1 else 0 end), 0) as eliminated
      into v_totals
      from public.season_participants
      where season_id = p_season_id;

      insert into public.season_results (
        season_id, total_registered, total_survivors, total_eliminated,
        survival_rate_bps, finalized_at, published_at
      )
      values (
        p_season_id,
        v_totals.total,
        v_totals.survivors,
        v_totals.eliminated,
        case
          when v_totals.total = 0 then 0
          else ((v_totals.survivors * 10000 + v_totals.total / 2) / v_totals.total)::integer
        end,
        v_now,
        v_now
      )
      on conflict (season_id) do nothing;

      update public.seasons
         set status = 'completed', updated_at = v_now
       where id = p_season_id and status <> 'cancelled';
    else
      update public.seasons
         set status = 'active', updated_at = v_now
       where id = p_season_id and status = 'registration_open';
    end if;

    insert into public.audit_events (
      id, occurred_at, actor_type, actor_id, action,
      target_type, target_id, season_id, metadata_json
    )
    values (
      gen_random_uuid(), v_now, 'system', null, 'round.finalized',
      'round', v_round.id::text, p_season_id,
      jsonb_build_object(
        'roundNumber', v_round.round_number,
        'eliminated', v_round_eliminated,
        'survivors', v_survivors_this
      )
    );

    v_total_eliminated := v_total_eliminated + v_round_eliminated;
    v_finalized := v_finalized + 1;
  end loop;

  return jsonb_build_object(
    'dueRounds', v_due,
    'finalizedRounds', v_finalized,
    'eliminated', v_total_eliminated,
    'survivors', 0
  );
end;
$$;

create function public._finalize_playable_edition() returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_edition public.seasons;
begin
  select * into v_edition from public._get_playable_edition();
  if v_edition.id is null then
    return jsonb_build_object(
      'dueRounds', 0, 'finalizedRounds', 0, 'eliminated', 0, 'survivors', 0
    );
  end if;
  return public._finalize_due_rounds(v_edition.id);
end;
$$;

-- ---------------------------------------------------------------------------
-- Public RPC API
-- ---------------------------------------------------------------------------

create function public.get_home_state(p_visitor_country text default null)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_edition public.seasons;
  v_counts jsonb;
  v_country_counts jsonb;
  v_recent_joiners jsonb;
  v_recent_check_ins jsonb;
  v_country text;
begin
  perform public._finalize_playable_edition();
  select * into v_edition from public._get_playable_edition();

  if v_edition.id is null then
    return jsonb_build_object(
      'edition', null,
      'counts', jsonb_build_object('totalRegistered', 0, 'alive', 0, 'eliminated', 0, 'survivors', 0),
      'countryCounts', '[]'::jsonb,
      'recentJoiners', '[]'::jsonb,
      'recentCheckIns', '[]'::jsonb,
      'visitorCountry', null
    );
  end if;

  v_counts := public._counts_for_season(v_edition.id);

  select coalesce(
    jsonb_agg(jsonb_build_object('code', code, 'count', cnt) order by cnt desc, code asc),
    '[]'::jsonb
  ) into v_country_counts
  from (
    select pr.country_code as code, count(*) as cnt
      from public.season_participants p
      join public.profiles pr on pr.id = p.profile_id
     where p.season_id = v_edition.id
       and pr.country_code is not null
       and pr.country_code not in ('SY', 'KP')
     group by pr.country_code
  ) x;

  select coalesce(
    jsonb_agg(
      jsonb_build_object('humanNumber', human_number, 'countryCode', country_code)
      order by registered_at desc, human_number desc
    ),
    '[]'::jsonb
  ) into v_recent_joiners
  from (
    select p.human_number, pr.country_code, p.registered_at
      from public.season_participants p
      join public.profiles pr on pr.id = p.profile_id
     where p.season_id = v_edition.id
     order by p.registered_at desc, p.human_number desc
     limit 6
  ) x;

  select coalesce(
    jsonb_agg(
      jsonb_build_object('humanNumber', human_number, 'countryCode', country_code)
      order by checked_in_at desc
    ),
    '[]'::jsonb
  ) into v_recent_check_ins
  from (
    select p.human_number, pr.country_code, c.checked_in_at
      from public.check_ins c
      join public.season_participants p on p.id = c.participant_id
      join public.profiles pr on pr.id = p.profile_id
     where c.season_id = v_edition.id
     order by c.checked_in_at desc
     limit 5
  ) x;

  v_country := upper(btrim(coalesce(p_visitor_country, '')));
  if v_country !~ '^[A-Z]{2}$' or v_country in ('XX', 'T1', 'SY', 'KP') then
    v_country := null;
  end if;

  return jsonb_build_object(
    'edition', public._edition_json(v_edition),
    'counts', v_counts,
    'countryCounts', v_country_counts,
    'recentJoiners', v_recent_joiners,
    'recentCheckIns', v_recent_check_ins,
    'visitorCountry', v_country
  );
end;
$$;

create function public.get_run_dashboard() returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now bigint := public._now_ms();
  v_profile public.profiles;
  v_edition public.seasons;
  v_participant public.season_participants;
  v_checked jsonb;
  v_current record;
  v_current_count integer := 0;
  v_my_position integer := null;
  v_mine record;
begin
  if auth.uid() is null then
    return jsonb_build_object('authenticated', false);
  end if;

  v_profile := public._ensure_profile();
  if v_profile.deleted_at is not null then
    return jsonb_build_object('authenticated', false);
  end if;

  perform public._finalize_playable_edition();
  select * into v_edition from public._get_playable_edition();

  if v_edition.id is null then
    return jsonb_build_object(
      'authenticated', true,
      'profile', public._profile_json(v_profile),
      'edition', null,
      'rounds', '[]'::jsonb,
      'participant', null,
      'checkedRoundNumbers', '[]'::jsonb,
      'currentRoundNumber', null,
      'currentRoundCheckInCount', 0,
      'myCheckInPosition', null,
      'counts', jsonb_build_object('totalRegistered', 0, 'alive', 0, 'eliminated', 0, 'survivors', 0)
    );
  end if;

  select * into v_participant
    from public.season_participants
   where season_id = v_edition.id and profile_id = v_profile.id;

  v_checked := '[]'::jsonb;
  if v_participant.id is not null then
    select coalesce(jsonb_agg(round_number order by round_number asc), '[]'::jsonb)
      into v_checked
      from public.check_ins
     where participant_id = v_participant.id;
  end if;

  select r.id, r.round_number, d.effective_closes_at
    into v_current
    from public.survival_rounds r
    join public.round_effective_deadlines d on d.round_id = r.id
   where r.season_id = v_edition.id
     and r.status not in ('finalized', 'cancelled')
     and r.opens_at <= v_now
     and v_now < d.effective_closes_at
   order by r.round_number asc
   limit 1;

  if v_current.id is not null then
    select count(*) into v_current_count
      from public.check_ins
     where round_id = v_current.id;

    if v_participant.id is not null then
      select checked_in_at into v_mine
        from public.check_ins
       where participant_id = v_participant.id and round_id = v_current.id;
      if v_mine.checked_in_at is not null then
        select count(*) into v_my_position
          from public.check_ins
         where round_id = v_current.id
           and checked_in_at <= v_mine.checked_in_at;
      end if;
    end if;
  end if;

  return jsonb_build_object(
    'authenticated', true,
    'profile', public._profile_json(v_profile),
    'edition', public._edition_json(v_edition),
    'rounds', public._rounds_json(v_edition.id),
    'participant', public._participant_json(v_participant),
    'checkedRoundNumbers', v_checked,
    'currentRoundNumber', v_current.round_number,
    'currentRoundCheckInCount', v_current_count,
    'myCheckInPosition', v_my_position,
    'counts', public._counts_for_season(v_edition.id)
  );
end;
$$;

create function public.register_for_edition() returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now bigint := public._now_ms();
  v_profile public.profiles;
  v_edition public.seasons;
  v_existing public.season_participants;
  v_round1_closes bigint;
  v_deadline bigint;
  v_human integer;
  v_participant public.season_participants;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  v_profile := public._ensure_profile();
  if v_profile.deleted_at is not null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  perform public._finalize_playable_edition();
  select * into v_edition from public._get_playable_edition();
  if v_edition.id is null then
    return jsonb_build_object('ok', false, 'error', 'no_edition');
  end if;
  if v_edition.status = 'completed' then
    return jsonb_build_object('ok', false, 'error', 'edition_completed');
  end if;

  select * into v_existing
    from public.season_participants
   where season_id = v_edition.id and profile_id = v_profile.id;
  if v_existing.id is not null then
    return jsonb_build_object(
      'ok', true,
      'participant', public._participant_json(v_existing),
      'alreadyRegistered', true
    );
  end if;

  select d.effective_closes_at into v_round1_closes
    from public.survival_rounds r
    join public.round_effective_deadlines d on d.round_id = r.id
   where r.season_id = v_edition.id and r.round_number = 1;

  v_deadline := case
    when v_edition.kind = 'beta' then coalesce(v_round1_closes, v_edition.registration_closes_at)
    else v_edition.registration_closes_at
  end;

  if v_edition.status <> 'registration_open' or v_now > v_deadline then
    return jsonb_build_object('ok', false, 'error', 'registration_closed');
  end if;

  insert into public.season_human_id_counters (season_id, last_number, updated_at)
  values (v_edition.id, 1, v_now)
  on conflict (season_id) do update set
    last_number = public.season_human_id_counters.last_number + 1,
    updated_at = excluded.updated_at
  returning last_number into v_human;

  insert into public.season_participants (
    id, season_id, profile_id, human_number, status, survived_count,
    registered_at, eliminated_at, eliminated_round, updated_at
  )
  values (
    gen_random_uuid(), v_edition.id, v_profile.id, v_human, 'alive', 0,
    v_now, null, null, v_now
  )
  on conflict (season_id, profile_id) do nothing;

  select * into v_participant
    from public.season_participants
   where season_id = v_edition.id and profile_id = v_profile.id;
  if v_participant.id is null then
    return jsonb_build_object('ok', false, 'error', 'no_edition');
  end if;

  if v_participant.human_number = v_human then
    insert into public.audit_events (
      id, occurred_at, actor_type, actor_id, action,
      target_type, target_id, season_id, metadata_json
    )
    values (
      gen_random_uuid(), v_now, 'participant', v_profile.id::text,
      'participant.registered', 'participant', v_participant.id::text,
      v_edition.id, jsonb_build_object('human_number', v_human)
    );
    return jsonb_build_object(
      'ok', true,
      'participant', public._participant_json(v_participant),
      'alreadyRegistered', false
    );
  end if;

  return jsonb_build_object(
    'ok', true,
    'participant', public._participant_json(v_participant),
    'alreadyRegistered', true
  );
end;
$$;

create function public.check_in() returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now bigint := public._now_ms();
  v_profile public.profiles;
  v_edition public.seasons;
  v_participant public.season_participants;
  v_current record;
  v_inserted record;
  v_existing record;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  v_profile := public._ensure_profile();
  if v_profile.deleted_at is not null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  perform public._finalize_playable_edition();
  select * into v_edition from public._get_playable_edition();
  if v_edition.id is null then
    return jsonb_build_object('ok', false, 'error', 'no_edition');
  end if;

  select * into v_participant
    from public.season_participants
   where season_id = v_edition.id and profile_id = v_profile.id;
  if v_participant.id is null then
    return jsonb_build_object('ok', false, 'error', 'not_registered');
  end if;
  if v_participant.status = 'eliminated' then
    return jsonb_build_object('ok', false, 'error', 'eliminated');
  end if;
  if v_participant.status = 'survivor' then
    return jsonb_build_object('ok', false, 'error', 'already_survivor');
  end if;

  select r.id, r.round_number, d.effective_closes_at
    into v_current
    from public.survival_rounds r
    join public.round_effective_deadlines d on d.round_id = r.id
   where r.season_id = v_edition.id
     and r.status not in ('finalized', 'cancelled')
     and r.opens_at <= v_now
     and v_now < d.effective_closes_at
   order by r.round_number asc
   limit 1;

  if v_current.id is null then
    return jsonb_build_object('ok', false, 'error', 'no_round_open');
  end if;

  insert into public.check_ins (
    id, season_id, round_id, participant_id, round_number, checked_in_at
  )
  values (
    gen_random_uuid(), v_edition.id, v_current.id, v_participant.id,
    v_current.round_number, v_now
  )
  on conflict (participant_id, round_id) do nothing
  returning id, checked_in_at into v_inserted;

  if v_inserted.id is not null then
    insert into public.audit_events (
      id, occurred_at, actor_type, actor_id, action,
      target_type, target_id, season_id, metadata_json
    )
    values (
      gen_random_uuid(), v_now, 'participant', v_profile.id::text,
      'participant.checked_in', 'participant', v_participant.id::text,
      v_edition.id, jsonb_build_object('round_number', v_current.round_number)
    );
    return jsonb_build_object(
      'ok', true,
      'roundNumber', v_current.round_number,
      'checkedInAt', v_inserted.checked_in_at,
      'alreadyChecked', false
    );
  end if;

  select checked_in_at into v_existing
    from public.check_ins
   where participant_id = v_participant.id and round_id = v_current.id;

  return jsonb_build_object(
    'ok', true,
    'roundNumber', v_current.round_number,
    'checkedInAt', v_existing.checked_in_at,
    'alreadyChecked', true
  );
end;
$$;

create function public.set_x_handle(p_x_handle text) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_clean text;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  v_profile := public._ensure_profile();
  if v_profile.deleted_at is not null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  v_clean := btrim(coalesce(p_x_handle, ''));
  v_clean := regexp_replace(v_clean, '^@+', '');
  if v_clean = '' then
    v_clean := null;
  end if;
  if v_clean is not null and v_clean !~ '^[A-Za-z0-9_]{1,15}$' then
    return jsonb_build_object('ok', false, 'error', 'invalid_x');
  end if;

  update public.profiles
     set x_handle = v_clean, updated_at = public._now_ms()
   where id = v_profile.id;

  return jsonb_build_object('ok', true, 'xHandle', v_clean);
end;
$$;

create function public.forget_device() returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now bigint := public._now_ms();
  v_profile public.profiles;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'not_authenticated');
  end if;

  v_profile := public._ensure_profile();
  if v_profile.deleted_at is not null then
    return jsonb_build_object('ok', true);
  end if;

  update public.profiles
     set display_name = null,
         country_code = null,
         x_handle = null,
         deleted_at = v_now,
         updated_at = v_now
   where id = v_profile.id and deleted_at is null;

  insert into public.audit_events (
    id, occurred_at, actor_type, actor_id, action,
    target_type, target_id, season_id, metadata_json
  )
  values (
    gen_random_uuid(), v_now, 'participant', v_profile.id::text,
    'player.forgotten', 'profile', v_profile.id::text, null, null
  );

  return jsonb_build_object('ok', true);
end;
$$;

create function public.list_survivors() returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_edition public.seasons;
  v_survivors jsonb;
begin
  perform public._finalize_playable_edition();

  select * into v_edition
    from public.seasons
   where status = 'completed'
   order by created_at desc
   limit 1;

  if v_edition.id is null then
    select * into v_edition from public._get_playable_edition();
  end if;

  if v_edition.id is null then
    return jsonb_build_object(
      'edition', null,
      'counts', jsonb_build_object('totalRegistered', 0, 'alive', 0, 'eliminated', 0, 'survivors', 0),
      'survivors', '[]'::jsonb
    );
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'humanNumber', human_number,
        'survivedCount', survived_count,
        'registeredAt', registered_at
      )
      order by human_number asc
    ),
    '[]'::jsonb
  ) into v_survivors
  from public.season_participants
  where season_id = v_edition.id and status = 'survivor';

  return jsonb_build_object(
    'edition', public._edition_json(v_edition),
    'counts', public._counts_for_season(v_edition.id),
    'survivors', v_survivors
  );
end;
$$;

create function public.get_certificate() returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_profile public.profiles;
  v_edition public.seasons;
  v_participant public.season_participants;
begin
  if auth.uid() is null then
    return jsonb_build_object('authenticated', false);
  end if;

  v_profile := public._ensure_profile();
  if v_profile.deleted_at is not null then
    return jsonb_build_object('authenticated', false);
  end if;

  perform public._finalize_playable_edition();
  select * into v_edition from public._get_playable_edition();

  if v_edition.id is null then
    return jsonb_build_object(
      'authenticated', true,
      'edition', null,
      'participant', null,
      'xHandle', v_profile.x_handle
    );
  end if;

  select * into v_participant
    from public.season_participants
   where season_id = v_edition.id and profile_id = v_profile.id;

  return jsonb_build_object(
    'authenticated', true,
    'edition', public._edition_json(v_edition),
    'participant', public._participant_json(v_participant),
    'xHandle', v_profile.x_handle
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Privileges and RLS: tables stay private; only the RPC API is callable.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.seasons enable row level security;
alter table public.season_human_id_counters enable row level security;
alter table public.survival_rounds enable row level security;
alter table public.season_participants enable row level security;
alter table public.check_ins enable row level security;
alter table public.eliminations enable row level security;
alter table public.round_finalizations enable row level security;
alter table public.outage_grace_periods enable row level security;
alter table public.season_results enable row level security;
alter table public.audit_events enable row level security;

revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

revoke execute on function public._guard_grace_period_insert() from public, anon, authenticated;
revoke execute on function public._reject_mutation() from public, anon, authenticated;
revoke execute on function public._now_ms() from public, anon, authenticated;
revoke execute on function public._get_playable_edition() from public, anon, authenticated;
revoke execute on function public._edition_json(public.seasons) from public, anon, authenticated;
revoke execute on function public._participant_json(public.season_participants) from public, anon, authenticated;
revoke execute on function public._profile_json(public.profiles) from public, anon, authenticated;
revoke execute on function public._counts_for_season(uuid) from public, anon, authenticated;
revoke execute on function public._ensure_profile() from public, anon, authenticated;
revoke execute on function public._rounds_json(uuid) from public, anon, authenticated;
revoke execute on function public._finalize_due_rounds(uuid) from public, anon, authenticated;
revoke execute on function public._finalize_playable_edition() from public, anon, authenticated;

revoke execute on function public.get_home_state(text) from public;
revoke execute on function public.get_run_dashboard() from public;
revoke execute on function public.register_for_edition() from public;
revoke execute on function public.check_in() from public;
revoke execute on function public.set_x_handle(text) from public;
revoke execute on function public.forget_device() from public;
revoke execute on function public.list_survivors() from public;
revoke execute on function public.get_certificate() from public;

grant execute on function public.get_home_state(text) to anon, authenticated;
grant execute on function public.get_run_dashboard() to authenticated;
grant execute on function public.register_for_edition() to authenticated;
grant execute on function public.check_in() to authenticated;
grant execute on function public.set_x_handle(text) to authenticated;
grant execute on function public.forget_device() to authenticated;
grant execute on function public.list_survivors() to anon, authenticated;
grant execute on function public.get_certificate() to authenticated;
