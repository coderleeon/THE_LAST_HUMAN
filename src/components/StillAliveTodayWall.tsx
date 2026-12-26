import { formatHumanId } from "@/lib/format";
import { countryName } from "@/lib/ticker";
import type { TodayCheckInsState } from "@/lib/types";

function countryLabel(code: string | null): string {
  return countryName(code) ?? "Somewhere on Earth";
}

/**
 * Live wall of everyone who has checked in during the currently open day.
 * Rendered on /play and refreshed by the page's 10-second live polling.
 */
export function StillAliveTodayWall({
  state,
}: {
  state: TodayCheckInsState | null;
}) {
  const roundNumber = state?.roundNumber ?? null;
  const rows = state?.checkIns ?? [];
  const total = state?.totalCheckedIn ?? rows.length;
  const onWall = rows.some((row) => row.isMe);

  return (
    <section
      className="card-pop bg-paper p-6 sm:p-8"
      aria-label="Humans who decided to stay alive today"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold tracking-[0.22em] text-muted">
            STILL ALIVE TODAY
          </p>
          <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
            {roundNumber !== null
              ? `Day ${roundNumber}: who decided to stay alive`
              : "Who decided to stay alive"}
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-muted">
            {roundNumber === null
              ? state === null
                ? "Loading today's wall…"
                : "No survival day is open right now. This wall lights up as soon as the next day starts — everyone who checks in appears here in real time."
              : rows.length === 0
                ? "Nobody has checked in yet today. Be the first to decide to stay alive."
                : onWall
                  ? `You're on today's wall. ${total === 1 ? "Keep the streak going" : "Here's everyone who showed up with you"} — updated live.`
                  : "These humans decided to stay alive today. Check in before the day closes to join them."}
          </p>
        </div>
        {roundNumber !== null ? (
          <span className="rounded-full border-2 border-ink bg-mint px-4 py-1 text-xs font-extrabold shadow-[2px_2px_0_var(--color-ink)]">
            {total} {total === 1 ? "HUMAN" : "HUMANS"} SO FAR
          </span>
        ) : null}
      </div>

      {roundNumber !== null && rows.length > 0 ? (
        <div className="mt-5 max-h-80 overflow-y-auto pr-1">
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((row) => (
              <li
                key={`${row.position}-${row.humanNumber}`}
                className={`flex items-center gap-2.5 rounded-xl border-2 px-3 py-2 ${
                  row.isMe
                    ? "border-ink bg-mint shadow-[3px_3px_0_var(--color-ink)]"
                    : "border-ink/20 bg-cream"
                }`}
              >
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-gold text-[11px] font-extrabold">
                  #{row.position}
                </span>
                <span className="font-display text-base font-extrabold">
                  {formatHumanId(row.humanNumber)}
                </span>
                {row.isMe ? (
                  <span className="rounded-full border border-ink bg-paper px-2 py-0.5 text-[10px] font-extrabold tracking-[0.12em]">
                    YOU
                  </span>
                ) : null}
                <span className="ml-auto truncate text-xs font-semibold text-muted">
                  {countryLabel(row.countryCode)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
