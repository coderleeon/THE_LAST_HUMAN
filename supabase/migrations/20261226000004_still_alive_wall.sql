-- "Still alive today" wall: lists everyone who has checked in during the
-- currently open survival round, in check-in order. Exposes only what is
-- already public elsewhere (Human ID, optional country code, check-in time)
-- and flags the caller's own row when authenticated.

create or replace function public.get_today_check_ins() returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_now bigint := public._now_ms();
  v_edition public.seasons;
  v_round record;
  v_me_profile_id uuid;
  v_total integer := 0;
  v_check_ins jsonb;
begin
  perform public._finalize_playable_edition();
  select * into v_edition from public._get_playable_edition();

  if v_edition.id is null then
    return jsonb_build_object(
      'edition', null,
      'roundNumber', null,
      'roundOpensAt', null,
      'roundClosesAt', null,
      'checkIns', '[]'::jsonb,
      'totalCheckedIn', 0
    );
  end if;

  select r.id, r.round_number, r.opens_at, d.effective_closes_at
    into v_round
    from public.survival_rounds r
    join public.round_effective_deadlines d on d.round_id = r.id
   where r.season_id = v_edition.id
     and r.status not in ('finalized', 'cancelled')
     and r.opens_at <= v_now
     and v_now < d.effective_closes_at
   order by r.round_number asc
   limit 1;

  if v_round.id is null then
    return jsonb_build_object(
      'edition', public._edition_json(v_edition),
      'roundNumber', null,
      'roundOpensAt', null,
      'roundClosesAt', null,
      'checkIns', '[]'::jsonb,
      'totalCheckedIn', 0
    );
  end if;

  if auth.uid() is not null then
    select pr.id into v_me_profile_id
      from public.profiles pr
     where pr.auth_user_id = auth.uid()
       and pr.deleted_at is null;
  end if;

  select count(*) into v_total
    from public.check_ins c
   where c.round_id = v_round.id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'position', x.position,
        'humanNumber', x.human_number,
        'countryCode', x.country_code,
        'checkedInAt', x.checked_in_at,
        'isMe', x.is_me
      )
      order by x.position asc
    ),
    '[]'::jsonb
  ) into v_check_ins
  from (
    select
      row_number() over (
        order by c.checked_in_at asc, p.human_number asc
      )::integer as position,
      p.human_number,
      pr.country_code,
      c.checked_in_at,
      (v_me_profile_id is not null and p.profile_id = v_me_profile_id) as is_me
    from public.check_ins c
    join public.season_participants p on p.id = c.participant_id
    join public.profiles pr on pr.id = p.profile_id
    where c.round_id = v_round.id
    order by c.checked_in_at asc, p.human_number asc
    limit 500
  ) x;

  return jsonb_build_object(
    'edition', public._edition_json(v_edition),
    'roundNumber', v_round.round_number,
    'roundOpensAt', v_round.opens_at,
    'roundClosesAt', v_round.effective_closes_at,
    'checkIns', v_check_ins,
    'totalCheckedIn', v_total
  );
end;
$$;

revoke execute on function public.get_today_check_ins() from public;
grant execute on function public.get_today_check_ins() to anon, authenticated;
