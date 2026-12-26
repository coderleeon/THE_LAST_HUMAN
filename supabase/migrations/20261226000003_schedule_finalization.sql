-- Optional optimization: finalize due rounds every 5 minutes with pg_cron.
-- Rounds are also finalized lazily inside every public/authenticated RPC, so
-- this job is never required for correctness and cannot block play.

create extension if not exists pg_cron with schema pg_catalog;

do $$
begin
  if exists (
    select 1 from cron.job where jobname = 'the-last-human-finalize'
  ) then
    perform cron.unschedule('the-last-human-finalize');
  end if;
end
$$;

select cron.schedule(
  'the-last-human-finalize',
  '*/5 * * * *',
  'select public._finalize_playable_edition();'
);
