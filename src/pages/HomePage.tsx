import { useCallback, useEffect, useMemo, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { Notice } from "@/components/Notice";
import { TopBar } from "@/components/TopBar";
import { WorldMapBoard } from "@/components/WorldMapBoard";
import { ensureAnonymousSession, fetchHomeState } from "@/lib/api";
import { useSession } from "@/lib/auth";
import { useDocumentTitle, useLiveRefresh } from "@/lib/hooks";
import { Link, navigate, useLocation } from "@/lib/router";
import { buildTickerItems } from "@/lib/ticker";
import type { HomeState, SeasonRecord } from "@/lib/types";

const STEPS = [
  {
    number: "1",
    title: "Join the edition",
    body: "Claim your spot and get your Human ID for this edition. One life, one entry — no second chances.",
    tone: "bg-gold",
  },
  {
    number: "2",
    title: "Check in every day",
    body: "Dec 25 to Dec 31 (UTC). Open the game once a day and tap “I'M STILL ALIVE”. That's your day saved.",
    tone: "bg-peach",
  },
  {
    number: "3",
    title: "Miss a day, you're out",
    body: "No revival, no buying back in. Survive all 7 days and you're an official survivor on Jan 1.",
    tone: "bg-mint",
  },
] as const;

const DAYS = [
  { label: "Day 1", date: "Dec 25" },
  { label: "Day 2", date: "Dec 26" },
  { label: "Day 3", date: "Dec 27" },
  { label: "Day 4", date: "Dec 28" },
  { label: "Day 5", date: "Dec 29" },
  { label: "Day 6", date: "Dec 30" },
  { label: "Day 7", date: "Dec 31" },
] as const;

function topBannerLabel(edition: SeasonRecord | null): string {
  if (!edition) return "NEXT EDITION SOON";
  switch (edition.status) {
    case "registration_open":
      return "REGISTRATION OPEN";
    case "registration_closed":
    case "active":
      return "EDITION LIVE";
    case "completed":
      return "EDITION COMPLETED";
    case "cancelled":
      return "NEXT EDITION SOON";
    default:
      return "NEXT EDITION SOON";
  }
}

function editionStateLabel(edition: SeasonRecord): string {
  const kind =
    edition.kind === "beta"
      ? "BETA"
      : edition.kind === "experimental"
        ? "EXPERIMENTAL"
        : "OFFICIAL";
  const state =
    edition.status === "completed"
      ? "COMPLETED"
      : edition.status === "registration_open" ||
          edition.status === "registration_closed" ||
          edition.status === "active"
        ? "LIVE"
        : edition.status.toUpperCase();
  return `${edition.editionLabel.toUpperCase()} · ${kind} · ${state}`;
}

export function HomePage() {
  useDocumentTitle("The Last Human — 7 Days. One Life. Survive the Year.");
  const { search } = useLocation();
  const wasReset = new URLSearchParams(search).get("reset") === "1";

  const session = useSession();
  const [state, setState] = useState<HomeState | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await fetchHomeState();
      setState(next);
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  useLiveRefresh(load, 10_000);

  const tickerItems = useMemo(
    () =>
      buildTickerItems({
        visitorCountry: state?.visitorCountry ?? null,
        joiners: state?.recentJoiners ?? [],
        checkIns: state?.recentCheckIns ?? [],
      }),
    [state?.visitorCountry, state?.recentJoiners, state?.recentCheckIns],
  );

  const edition = state?.edition ?? null;
  const counts = state?.counts ?? {
    totalRegistered: 0,
    alive: 0,
    eliminated: 0,
    survivors: 0,
  };

  async function handleJoin() {
    setJoining(true);
    setJoinError(null);
    try {
      await ensureAnonymousSession();
      navigate("/play");
    } catch (error) {
      setJoinError(
        error instanceof Error
          ? error.message
          : "Couldn't start your run. Please try again.",
      );
      setJoining(false);
    }
  }

  return (
    <div className="flex min-h-svh flex-col">
      <div className="border-b-2 border-ink bg-gold-soft">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs font-bold sm:px-8">
          <span>Dec 25–31 · 7 UTC days · One life per edition</span>
          <span className="rounded-full border-2 border-ink bg-paper px-3 py-0.5 text-[11px] tracking-[0.08em]">
            {topBannerLabel(edition)}
          </span>
        </div>
      </div>

      <TopBar />

      <main id="main" className="flex-1">
        <section className="mx-auto flex w-full max-w-3xl flex-col items-center px-5 pb-14 pt-8 text-center sm:px-8 sm:pb-20 sm:pt-14">
          <BrandMark className="h-20 w-20 rounded-[1.75rem] shadow-[4px_4px_0_var(--color-ink)]" />
          <p className="mt-5 text-xs font-extrabold tracking-[0.28em] text-muted">
            THE ANNUAL SURVIVAL EXPERIMENT
          </p>

          <h1 className="mt-4 max-w-2xl text-balance text-5xl font-extrabold leading-[0.98] sm:text-7xl">
            7 days. One life.{" "}
            <span className="text-berry">Don&apos;t miss a day.</span>
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-8 text-muted">
            Join the edition, get your Human ID, then check in{" "}
            <strong className="text-ink">“I&apos;M STILL ALIVE”</strong> once a
            day for seven days. Miss one day and you&apos;re eliminated. Survive
            all seven and you&apos;re a survivor.
          </p>

          {wasReset ? (
            <div className="mt-7 w-full max-w-xl">
              <Notice tone="success">
                This device was forgotten. Your run was wiped — join again
                whenever you&apos;re ready.
              </Notice>
            </div>
          ) : null}

          {joinError ? (
            <div className="mt-7 w-full max-w-xl">
              <Notice tone="error">{joinError}</Notice>
            </div>
          ) : null}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {session.loading ? (
              <span className="btn-pop cursor-wait bg-gold px-7 py-3.5 text-base opacity-70 sm:text-lg">
                Checking your run…
              </span>
            ) : session.hasSession ? (
              <Link
                href="/play"
                className="btn-pop bg-gold px-7 py-3.5 text-base sm:text-lg"
              >
                Open my run →
              </Link>
            ) : (
              <button
                type="button"
                onClick={handleJoin}
                disabled={joining}
                className="btn-pop bg-gold px-7 py-3.5 text-base sm:text-lg"
              >
                {joining ? "Starting your run…" : "Join the run →"}
              </button>
            )}
            <a
              href="#how"
              className="btn-pop bg-paper px-7 py-3.5 text-base sm:text-lg"
            >
              How it works
            </a>
          </div>

          <p className="mt-4 text-sm font-semibold text-muted">
            Takes 2 seconds to join.
          </p>

          <div
            className="mt-10 grid w-full grid-cols-7 gap-2 sm:gap-3"
            aria-label="The seven survival days, December 25 to 31 UTC"
          >
            {DAYS.map((day) => (
              <div
                key={day.label}
                className="rounded-2xl border-2 border-ink bg-paper px-1 py-3 shadow-[3px_3px_0_var(--color-ink)]"
              >
                <p className="font-display text-[11px] font-extrabold sm:text-sm">
                  {day.label}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-muted sm:text-xs">
                  {day.date}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs font-semibold text-muted">
            Seven rounds · Dec 25 00:00 – Jan 1 00:00 UTC
          </p>

          <div className="card-pop mt-8 w-full max-w-xl bg-paper px-6 py-5">
            {state === null ? (
              loadError ? (
                <>
                  <p className="text-xs font-extrabold tracking-[0.2em] text-muted">
                    GLOBAL COUNTER
                  </p>
                  <p className="mt-2 font-display text-3xl font-extrabold">
                    Reconnecting…
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    Couldn&apos;t load the live counter just now. We&apos;ll try
                    again automatically.
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-extrabold tracking-[0.2em] text-muted">
                    GLOBAL COUNTER
                  </p>
                  <p className="mt-2 font-display text-3xl font-extrabold">
                    Loading live counter…
                  </p>
                </>
              )
            ) : edition ? (
              <>
                <p className="text-xs font-extrabold tracking-[0.2em] text-muted">
                  {editionStateLabel(edition)}
                </p>
                <p className="mt-2 font-display text-5xl font-extrabold">
                  {counts.alive}
                </p>
                <p className="text-sm font-bold">
                  {counts.alive === 1 ? "human alive right now" : "humans alive right now"}
                </p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  {counts.totalRegistered} joined · {counts.eliminated}{" "}
                  eliminated · {counts.survivors} survived all 7
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-extrabold tracking-[0.2em] text-muted">
                  GLOBAL COUNTER
                </p>
                <p className="mt-2 font-display text-3xl font-extrabold">
                  No edition open yet
                </p>
                <p className="mt-2 text-sm leading-6 text-muted">
                  When an edition goes live, this counter shows exactly how many
                  humans are still alive — updated as players are eliminated
                  each day.
                </p>
              </>
            )}
            {loadError && state !== null ? (
              <p className="mt-3 text-xs font-semibold text-berry">
                Live updates are paused — retrying automatically.
              </p>
            ) : null}
          </div>
        </section>

        <div className="border-t-2 border-ink bg-paper px-5 py-12 sm:px-8">
          <WorldMapBoard
            tickerItems={tickerItems}
            countryCounts={state?.countryCounts ?? []}
          />
        </div>

        <section id="how" className="border-t-2 border-ink bg-paper">
          <div className="mx-auto w-full max-w-5xl px-5 py-16 sm:px-8 sm:py-20">
            <div className="text-center">
              <p className="text-xs font-extrabold tracking-[0.22em] text-muted">
                HOW IT WORKS
              </p>
              <h2 className="mt-3 text-3xl font-extrabold sm:text-4xl">
                Show up daily, or you&apos;re done.
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-base leading-7 text-muted">
                Simple rules. Brutal outcome.
              </p>
            </div>

            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {STEPS.map((step) => (
                <article key={step.number} className="card-pop p-6">
                  <span
                    className={`inline-flex h-11 w-11 items-center justify-center rounded-full border-2 border-ink font-display text-lg font-extrabold ${step.tone}`}
                  >
                    {step.number}
                  </span>
                  <h3 className="mt-4 text-2xl font-extrabold">{step.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{step.body}</p>
                </article>
              ))}
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-2">
              <article className="card-pop bg-peach p-6 sm:p-8">
                <p className="text-xs font-extrabold tracking-[0.2em]">
                  MISS A DAY
                </p>
                <h3 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                  Eliminated. For good.
                </h3>
                <p className="mt-2 text-sm leading-6 text-ink/80">
                  No streak repair, no paid revival, no rejoining the same
                  edition. Your run ends and you watch the survivors finish.
                </p>
              </article>
              <article className="card-pop bg-mint p-6 sm:p-8">
                <p className="text-xs font-extrabold tracking-[0.2em]">
                  SURVIVE ALL 7
                </p>
                <h3 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                  Official survivor.
                </h3>
                <p className="mt-2 text-sm leading-6 text-ink/80">
                  Seven check-ins, seven days in a row. Your Human ID makes the
                  record on Jan 1 — however many people manage it.
                </p>
              </article>
            </div>

            <div className="card-pop mt-8 flex flex-col gap-5 bg-gold-soft p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div>
                <p className="text-xs font-extrabold tracking-[0.2em]">
                  READY WHEN YOU ARE
                </p>
                <h3 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                  Your Human ID is waiting.
                </h3>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/80">
                  Join now to save your spot. When the edition opens,
                  you&apos;ll register once and your 7-day run begins.
                </p>
              </div>
              {session.loading ? null : session.hasSession ? (
                <Link
                  href="/play"
                  className="btn-pop shrink-0 bg-paper px-5 py-3 text-sm"
                >
                  Open my run
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={handleJoin}
                  disabled={joining}
                  className="btn-pop shrink-0 bg-paper px-5 py-3 text-sm"
                >
                  {joining ? "Starting…" : "Join →"}
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-ink bg-cream">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-2 px-5 py-6 text-center text-xs font-semibold text-muted sm:px-8">
          <p>the last human · 7 days. one life. survive the year.</p>
          <p className="text-[11px] tracking-[0.14em]">
            {edition
              ? edition.status === "completed"
                ? "EDITION COMPLETED"
                : "EDITION LIVE"
              : "NO EDITION ACTIVE YET"}
          </p>
        </div>
      </footer>
    </div>
  );
}
