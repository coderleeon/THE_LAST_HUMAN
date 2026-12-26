# Game Rules

> The first official edition is the **2027 Edition** (Dec 25–31, 2027 UTC).
> Registration is open now and closes when Round 1 begins on Dec 25, 2027 at
> 00:00 UTC. No 2026 official edition runs.

## Concept

The Last Human is a free annual global survival experiment. Each edition is
independent and covers the final seven days of the calendar year. Every
participant receives one virtual life and a unique Human ID within that
edition.

## Schedule (UTC)

Official calendar rounds use server-authoritative UTC time and half-open
intervals `round_start <= check_in_time < round_end`:

| Round | Starts (UTC) | Ends (UTC) |
| --- | --- | --- |
| 1 | Dec 25 00:00 | Dec 26 00:00 |
| 2 | Dec 26 00:00 | Dec 27 00:00 |
| 3 | Dec 27 00:00 | Dec 28 00:00 |
| 4 | Dec 28 00:00 | Dec 29 00:00 |
| 5 | Dec 29 00:00 | Dec 30 00:00 |
| 6 | Dec 30 00:00 | Dec 31 00:00 |
| 7 | Dec 31 00:00 | Jan 1 00:00 |

Registration closes when Round 1 begins. Deadlines are displayed in the
participant's local timezone with timezone name/abbreviation, while the
official calendar remains UTC. Client device clocks are never authoritative.
Cron Triggers and recovery jobs make decisions only from the server clock and
persisted deadlines.

Experimental/beta editions may use accelerated round durations and must be
clearly labelled. They never contaminate official historical records.

## Daily check-in

- Primary action: **"I'M STILL ALIVE"**.
- One successful check-in per participant per round.
- Repeated requests are idempotent and never increase the survival count.
- A check-in is confirmed only after server-side persistence.
- Refreshing or switching devices preserves confirmed status.

## Elimination

- Missing a round eliminates the participant from that edition after the round
  closes and finalization completes.
- Eliminated participants cannot check in again, rejoin the same edition,
  restore a streak or purchase a revival.
- Elimination refers only to the online experiment. No real-world harm or
  disturbing imagery is implied.
- Eliminated participants can view their final statistics, spectator data and
  country statistics.

## Survivors

- Completing all seven rounds makes a participant an official survivor.
- Multiple survivors, one survivor or zero survivors are all valid outcomes.
- No random elimination or arbitrary extra challenges are used to manufacture
  a single winner.
- Zero survivors is a valid published result.

## Fairness and outages

- Deadlines are fixed under normal circumstances.
- Grace periods are only for verified platform-wide outages, require explicit
  administrator authorization, are publicly disclosed and audited. They are
  append-only, approved no later than the original round close, and never
  reopen an expired or finalized round.
- Historical finalized results are never silently rewritten.
- Round 7 amendments must be published before results and must not silently
  change January 1 completion.
- Failed or missed scheduled jobs must never cause player elimination;
  finalization is chunked, retryable and idempotent, and manual recovery uses
  the same guards.
- There are no paid, privileged or individual revivals.

## Honesty and privacy

No fabricated player counts, activity, testimonials or historical results.
Country participation is optional and self-reported; nationality is never
inferred from IP address. There is no login and no email collection. Public
records never expose IP addresses, device/session identifiers or private data.
“Forget this device” removes public profile fields and sessions while
preserving only anonymous historical survival records.
