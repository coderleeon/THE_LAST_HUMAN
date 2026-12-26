-- Seed the first official annual edition: Dec 25–31, 2027 (UTC).
-- Registration is open now and closes when Round 1 begins on Dec 25, 2027.
-- The 2026 edition is intentionally skipped (see ROADMAP.md).

insert into public.seasons (
  id, slug, year, edition_label, kind, status,
  registration_opens_at, registration_closes_at, starts_at, ends_at,
  is_public, cancelled_at, created_at, updated_at
)
values (
  gen_random_uuid(),
  '2027-official',
  2027,
  '2027 Edition',
  'official',
  'registration_open',
  1798243200000, -- 2026-12-26T00:00:00Z
  1829692800000, -- 2027-12-25T00:00:00Z (Round 1 opens; registration closes)
  1829692800000, -- 2027-12-25T00:00:00Z
  1830297600000, -- 2028-01-01T00:00:00Z
  true,
  null,
  1798243200000,
  1798243200000
)
on conflict (slug) do nothing;

insert into public.survival_rounds (
  id, season_id, round_number, opens_at, closes_at, status,
  finalized_at, created_at, updated_at
)
select
  gen_random_uuid(),
  s.id,
  g,
  1829692800000 + (g - 1) * 86400000,
  1829692800000 + g * 86400000,
  'scheduled',
  null,
  1798243200000,
  1798243200000
from public.seasons s
cross join generate_series(1, 7) as g
where s.slug = '2027-official'
on conflict (season_id, round_number) do nothing;
