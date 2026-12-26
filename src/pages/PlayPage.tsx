import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Countdown } from "@/components/Countdown";
import { CopyShareButton } from "@/components/CopyShareButton";
import { Notice } from "@/components/Notice";
import { SadVisual } from "@/components/SadVisual";
import { StayAliveTicker } from "@/components/StayAliveTicker";
import { StillAliveCelebration } from "@/components/StillAliveCelebration";
import { StillAliveTodayWall } from "@/components/StillAliveTodayWall";
import { TopBar } from "@/components/TopBar";
import {
  checkIn,
  fetchHomeState,
  fetchRunDashboard,
  fetchTodayCheckIns,
  forgetDevice,
  registerForEdition,
  saveXHandle,
} from "@/lib/api";
import { useSession } from "@/lib/auth";
import {
  actionErrorMessage,
  formatDay,
  formatHumanId,
  streakBadge,
} from "@/lib/format";
import { useDocumentTitle, useLiveRefresh } from "@/lib/hooks";
import { Link, navigate } from "@/lib/router";
import { supabase } from "@/lib/supabase";
import { buildTickerItems } from "@/lib/ticker";
import type {
  RunDashboard,
  TickerItem,
  TodayCheckInsState,
} from "@/lib/types";

type NoticeState = { tone: "success" | "error"; text: string } | null;
type BusyAction = "register" | "check-in" | "x-handle" | "forget" | null;

export function PlayPage() {
  useDocumentTitle("My Run — The Last Human");
  const { loading: sessionLoading, hasSession } = useSession();

  const [dashboard, setDashboard] = useState<RunDashboard | null>(null);
  const [todayCheckIns, setTodayCheckIns] =
    useState<TodayCheckInsState | null>(null);
  const [celebrationRound, setCelebrationRound] = useState<number | null>(null);
  const [tickerItems, setTickerItems] = useState<TickerItem[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [busy, setBusy] = useState<BusyAction>(null);
  const [xInput, setXInput] = useState("");

  useEffect(() => {
    if (!sessionLoading && !hasSession) {
      navigate("/", { replace: true });
    }
  }, [sessionLoading, hasSession]);

  const load = useCallback(async () => {
    try {
      const [nextDashboard, home, nextToday] = await Promise.all([
        fetchRunDashboard(),
        fetchHomeState().catch(() => null),
        fetchTodayCheckIns().catch(() => null),
      ]);

      if (!nextDashboard.authenticated) {
        await supabase.auth.signOut({ scope: "local" }).catch(() => {});
        navigate("/", { replace: true });
        return;
      }

      setDashboard(nextDashboard);
      if (nextToday) {
        setTodayCheckIns(nextToday);
      }
      if (home) {
        setTickerItems(
          buildTickerItems({
            visitorCountry: home.visitorCountry,
            joiners: home.recentJoiners,
            checkIns: home.recentCheckIns,
          }),
        );
      }
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    if (hasSession) {
      void load();
    }
  }, [hasSession, load]);

  useLiveRefresh(() => {
    if (hasSession) {
      void load();
    }
  }, 10_000);

  const profileXHandle = dashboard?.profile?.xHandle ?? null;
  useEffect(() => {
    if (dashboard?.profile) {
      setXInput(dashboard.profile.xHandle ?? "");
    }
  }, [dashboard?.profile?.id, dashboard?.profile?.xHandle]);

  const handleTicker = useMemo(
    () =>
      tickerItems.length > 0
        ? tickerItems
        : buildTickerItems({ joiners: [], checkIns: [] }),
    [tickerItems],
  );

  const closeCelebration = useCallback(() => {
    setCelebrationRound(null);
  }, []);

  if (sessionLoading || !hasSession || !dashboard) {
    return (
      <div className="flex min-h-svh flex-col">
        <TopBar
          right={
            <span className="rounded-full bg-ink px-4 py-1.5 text-[11px] font-extrabold tracking-[0.12em] text-paper">
              MY RUN
            </span>
          }
        />
        <main
          id="main"
          className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center gap-4 px-5 py-16 text-center"
        >
          {loadError ? (
            <Notice tone="error">
              Couldn&apos;t load your run right now. Please check your
              connection.
            </Notice>
          ) : (
            <p className="text-sm font-bold text-muted">Loading your run…</p>
          )}
          {loadError ? (
            <button
              type="button"
              onClick={() => void load()}
              className="btn-pop bg-gold px-6 py-3 text-sm"
            >
              Try again
            </button>
          ) : null}
        </main>
      </div>
    );
  }

  const {
    edition,
    rounds,
    participant,
    checkedRoundNumbers,
    currentRoundNumber,
    currentRoundCheckInCount,
    myCheckInPosition,
    counts,
  } = dashboard;

  const currentRound = rounds.find(
    (round) => round.roundNumber === currentRoundNumber,
  );
  const nextRound = currentRoundNumber ? rounds[currentRoundNumber] : undefined;
  const shareText = participant
    ? `I'm still alive. Day ${checkedRoundNumbers.length} of 7 survived — Human ${formatHumanId(participant.humanNumber)} in The Last Human. ${counts.alive} humans alive right now.`
    : "";
  const checkedToday =
    currentRoundNumber !== null &&
    checkedRoundNumbers.includes(currentRoundNumber);
  const canRegister =
    Boolean(edition) &&
    !participant &&
    edition?.status === "registration_open";

  async function handleRegister() {
    setBusy("register");
    setNotice(null);
    try {
      const result = await registerForEdition();
      if (!result.ok) {
        setNotice({ tone: "error", text: actionErrorMessage(result.error) });
        return;
      }
      setNotice({
        tone: "success",
        text: `You're in — Human ID ${formatHumanId(result.participant.humanNumber)}. Now check in every day. Miss one and you're out.`,
      });
      await load();
    } catch {
      setNotice({
        tone: "error",
        text: "Couldn't join the edition just now. Please try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleCheckIn() {
    setBusy("check-in");
    setNotice(null);
    try {
      const result = await checkIn();
      if (!result.ok) {
        setNotice({ tone: "error", text: actionErrorMessage(result.error) });
        if (result.error === "not_authenticated") {
          await supabase.auth.signOut({ scope: "local" }).catch(() => {});
          navigate("/", { replace: true });
          return;
        }
        await load();
        return;
      }
      await load();
      if (result.alreadyChecked) {
        setNotice({
          tone: "success",
          text: `Day ${result.roundNumber} already saved. You're still alive — see you tomorrow.`,
        });
        return;
      }
      setCelebrationRound(result.roundNumber);
    } catch {
      setNotice({
        tone: "error",
        text: "Couldn't save your check-in just now. Please try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleSaveX(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy("x-handle");
    setNotice(null);
    try {
      const result = await saveXHandle(xInput);
      if (!result.ok) {
        setNotice({ tone: "error", text: actionErrorMessage(result.error) });
        if (result.error === "not_authenticated") {
          await supabase.auth.signOut({ scope: "local" }).catch(() => {});
          navigate("/", { replace: true });
        }
        return;
      }
      setNotice({
        tone: "success",
        text: result.xHandle
          ? "X handle saved. The world can find you while you survive."
          : "X handle removed.",
      });
      await load();
    } catch {
      setNotice({
        tone: "error",
        text: "Couldn't save your X handle just now. Please try again.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function handleForget() {
    setBusy("forget");
    setNotice(null);
    try {
      await forgetDevice();
      navigate("/?reset=1", { replace: true });
    } catch {
      setNotice({
        tone: "error",
        text: "Couldn't forget this device just now. Please try again.",
      });
      setBusy(null);
    }
  }

  return (
    <div className="flex min-h-svh flex-col">
      <div className="border-b-2 border-ink bg-gold-soft">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs font-bold sm:px-8">
          <span>
            {edition
              ? `${edition.editionLabel}${edition.kind === "beta" ? " · beta" : ""}`
              : "No edition open"}
          </span>
          <span className="rounded-full border-2 border-ink bg-paper px-3 py-0.5 text-[11px] tracking-[0.08em]">
            {edition ? `${counts.alive} HUMANS ALIVE` : "WAITING TO START"}
          </span>
        </div>
      </div>

      <TopBar
        right={
          <span className="rounded-full bg-ink px-4 py-1.5 text-[11px] font-extrabold tracking-[0.12em] text-paper">
            MY RUN
          </span>
        }
      />

      <main
        id="main"
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-5 pb-16 pt-6 sm:px-8 sm:pt-10"
      >
        {notice ? <Notice tone={notice.tone}>{notice.text}</Notice> : null}
        {loadError ? (
          <Notice tone="error">
            Live updates are paused — retrying automatically.
          </Notice>
        ) : null}

        {!edition ? (
          <section className="card-pop flex flex-col items-center bg-gold-soft px-6 py-12 text-center">
            <p className="text-xs font-extrabold tracking-[0.22em]">
              NO EDITION OPEN
            </p>
            <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">
              No edition is open yet.
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-ink/80">
              When an edition opens you&apos;ll join, get your Human ID, and
              start checking in daily.
            </p>
          </section>
        ) : (
          <>
            <section className="card-pop bg-gold-soft px-6 py-8 text-center sm:px-10 sm:py-10">
              <p className="text-xs font-extrabold tracking-[0.22em]">
                {edition.editionLabel.toUpperCase()}
                {edition.kind === "beta"
                  ? " · BETA · DAYS RESET 00:00 UTC"
                  : ""}
              </p>
              {participant ? (
                <>
                  <h1
                    className={`mt-3 font-display text-6xl font-extrabold sm:text-7xl ${
                      participant.status === "eliminated"
                        ? "text-ink/40 line-through"
                        : ""
                    }`}
                  >
                    {formatHumanId(participant.humanNumber)}
                  </h1>
                  <p className="mt-2 text-sm font-bold tracking-[0.14em]">
                    YOUR HUMAN ID
                  </p>
                </>
              ) : (
                <h1 className="mt-3 text-4xl font-extrabold sm:text-5xl">
                  Get your Human ID.
                </h1>
              )}
              <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-ink/80">
                {participant?.status === "survivor"
                  ? "You survived all seven days. You're in the Hall of Survivors."
                  : participant?.status === "eliminated"
                    ? `Eliminated on Day ${participant.eliminatedRound}. You survived ${participant.survivedCount} of 7 days.`
                    : participant
                      ? `Survived ${participant.survivedCount} of 7 days so far. Keep showing up.`
                      : "Join once to claim your Human ID for this edition."}
              </p>

              {participant?.status === "survivor" ? (
                <div className="mt-7 flex flex-wrap justify-center gap-3">
                  <Link
                    href="/certificate"
                    className="btn-pop bg-gold px-7 py-3.5 text-base sm:text-lg"
                  >
                    View survivor certificate →
                  </Link>
                  <Link
                    href="/survivors"
                    className="btn-pop bg-paper px-7 py-3.5 text-base sm:text-lg"
                  >
                    Hall of Survivors
                  </Link>
                </div>
              ) : participant?.status === "alive" ? (
                checkedToday ? (
                  <div className="mt-7 flex flex-col items-center gap-3">
                    <p className="rounded-full border-2 border-ink bg-gold px-4 py-1 text-[11px] font-extrabold tracking-[0.18em]">
                      {streakBadge(currentRoundNumber ?? 0)}
                    </p>
                    <p className="btn-pop cursor-default bg-mint px-7 py-3.5 text-base sm:text-lg">
                      Day {currentRoundNumber} saved ✓ Still alive
                    </p>
                    {myCheckInPosition !== null ? (
                      <p className="text-sm font-bold">
                        You were check-in #{myCheckInPosition} today ·{" "}
                        {currentRoundCheckInCount} humans checked in so far
                      </p>
                    ) : null}
                    {nextRound ? (
                      <Countdown
                        targetMs={nextRound.opensAt}
                        label={`Day ${nextRound.roundNumber} opens in`}
                      />
                    ) : (
                      <p className="text-sm font-bold text-muted">
                        Final day checked in — results land when the day closes.
                      </p>
                    )}
                    <CopyShareButton text={shareText} />
                  </div>
                ) : currentRoundNumber !== null ? (
                  <div className="mt-7 flex flex-col items-center gap-3">
                    {currentRound ? (
                      <Countdown
                        targetMs={currentRound.effectiveClosesAt}
                        label={`Day ${currentRoundNumber} closes in`}
                      />
                    ) : null}
                    <button
                      type="button"
                      onClick={handleCheckIn}
                      disabled={busy !== null}
                      className="btn-pop bg-gold px-8 py-4 text-lg sm:text-xl"
                    >
                      {busy === "check-in"
                        ? "Saving your check-in…"
                        : `I'M STILL ALIVE — Day ${currentRoundNumber}`}
                    </button>
                  </div>
                ) : (
                  <p className="btn-pop mt-7 cursor-not-allowed bg-paper px-7 py-3.5 text-base opacity-60 sm:text-lg">
                    I&apos;M STILL ALIVE
                  </p>
                )
              ) : participant?.status === "eliminated" ? (
                <p className="mt-5 text-sm font-semibold text-muted">
                  This edition is over for you. No revival — join the next
                  edition for a fresh life.
                </p>
              ) : canRegister ? (
                <button
                  type="button"
                  onClick={handleRegister}
                  disabled={busy !== null}
                  className="btn-pop mt-7 bg-gold px-7 py-3.5 text-base sm:text-lg"
                >
                  {busy === "register"
                    ? "Claiming your Human ID…"
                    : "Join edition — get my Human ID →"}
                </button>
              ) : (
                <p className="mt-5 text-sm font-semibold text-muted">
                  Registration is closed for this edition.
                </p>
              )}
            </section>

            {participant?.status === "eliminated" ? (
              <SadVisual
                humanId={formatHumanId(participant.humanNumber)}
                survivedCount={participant.survivedCount}
                eliminatedRound={participant.eliminatedRound ?? 0}
              />
            ) : null}

            <section
              aria-label="Your seven days"
              className="grid grid-cols-7 gap-2 sm:gap-3"
            >
              {rounds.map((round) => {
                const checked = checkedRoundNumbers.includes(round.roundNumber);
                const isCurrent = currentRoundNumber === round.roundNumber;
                const missed =
                  !checked &&
                  (round.status === "finalized" ||
                    (participant?.status === "eliminated" &&
                      (participant.eliminatedRound ?? 99) > round.roundNumber));
                return (
                  <div
                    key={round.id}
                    className={`rounded-2xl border-2 border-ink px-1 py-3 text-center shadow-[3px_3px_0_var(--color-ink)] ${
                      checked
                        ? "bg-mint"
                        : missed
                          ? "bg-peach"
                          : isCurrent
                            ? "bg-gold-soft"
                            : "bg-paper"
                    }`}
                  >
                    <p className="font-display text-[11px] font-extrabold sm:text-sm">
                      Day {round.roundNumber}
                    </p>
                    <p className="mt-0.5 hidden text-[10px] font-semibold text-muted sm:block sm:text-xs">
                      {formatDay(round.opensAt)}
                    </p>
                    <p
                      className="mt-1 text-sm font-extrabold"
                      aria-label={
                        checked
                          ? "Checked in"
                          : missed
                            ? "Missed"
                            : isCurrent
                              ? "Today"
                              : "Upcoming"
                      }
                    >
                      {checked ? "✓" : missed ? "✗" : isCurrent ? "●" : "○"}
                    </p>
                  </div>
                );
              })}
            </section>
            {participant?.status === "alive" &&
            currentRoundNumber !== null &&
            !checkedToday ? (
              <p className="-mt-4 text-center text-sm font-bold text-muted">
                Day {currentRoundNumber} is open now — check in before it
                closes.
              </p>
            ) : null}

            <StillAliveTodayWall state={todayCheckIns} />

            <section className="grid gap-5 md:grid-cols-4">
              <article className="card-pop p-6 text-center">
                <p className="text-xs font-extrabold tracking-[0.18em] text-muted">
                  HUMANS ALIVE
                </p>
                <p className="mt-2 font-display text-4xl font-extrabold">
                  {counts.alive}
                </p>
                <p className="mt-1 text-sm text-muted">
                  still in the game right now
                </p>
              </article>
              <article className="card-pop p-6 text-center">
                <p className="text-xs font-extrabold tracking-[0.18em] text-muted">
                  JOINED
                </p>
                <p className="mt-2 font-display text-4xl font-extrabold">
                  {counts.totalRegistered}
                </p>
                <p className="mt-1 text-sm text-muted">Human IDs issued</p>
              </article>
              <article className="card-pop p-6 text-center">
                <p className="text-xs font-extrabold tracking-[0.18em] text-muted">
                  ELIMINATED
                </p>
                <p className="mt-2 font-display text-4xl font-extrabold">
                  {counts.eliminated}
                </p>
                <p className="mt-1 text-sm text-muted">
                  missed a day, out for good
                </p>
              </article>
              <article className="card-pop p-6 text-center">
                <p className="text-xs font-extrabold tracking-[0.18em] text-muted">
                  SURVIVORS
                </p>
                <p className="mt-2 font-display text-4xl font-extrabold">
                  {counts.survivors}
                </p>
                <p className="mt-1 text-sm text-muted">
                  <Link
                    href="/survivors"
                    className="font-bold text-ink underline underline-offset-4"
                  >
                    Hall of Survivors →
                  </Link>
                </p>
              </article>
            </section>
          </>
        )}

        <section
          className="card-pop p-6 sm:p-8"
          aria-label="Optional X handle"
        >
          <p className="text-xs font-extrabold tracking-[0.22em] text-muted">
            LET THE WORLD KNOW YOU EXIST · OPTIONAL
          </p>
          <h2 className="mt-2 text-2xl font-extrabold">Add your X handle</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
            Totally optional — never needed to join or survive. If you add it,
            your survivor certificate can carry it so people can find you and
            follow the run.
          </p>
          {profileXHandle ? (
            <p className="mt-3 text-sm font-bold">
              Sharing as{" "}
              <a
                href={`https://x.com/${profileXHandle}`}
                target="_blank"
                rel="noreferrer"
                className="text-berry underline underline-offset-4"
              >
                @{profileXHandle}
              </a>
            </p>
          ) : null}
          <form
            onSubmit={handleSaveX}
            className="mt-4 flex max-w-md flex-wrap items-center gap-3"
          >
            <label htmlFor="x_handle" className="sr-only">
              X handle
            </label>
            <input
              id="x_handle"
              name="x_handle"
              type="text"
              maxLength={16}
              value={xInput}
              onChange={(event) => setXInput(event.target.value)}
              placeholder="@yourhandle (optional)"
              autoComplete="off"
              className="min-w-0 flex-1 rounded-full border-2 border-ink bg-cream px-4 py-2.5 text-sm font-semibold outline-none placeholder:text-muted/70 focus:border-berry"
            />
            <button
              type="submit"
              disabled={busy !== null}
              className="btn-pop bg-gold px-5 py-2.5 text-sm"
            >
              {busy === "x-handle" ? "Saving…" : "Save X handle"}
            </button>
          </form>
          <p className="mt-2 text-xs text-muted">
            Leave blank and save to remove it.
          </p>
        </section>

        <details className="rounded-2xl border-2 border-ink/20 bg-paper/70 p-5">
          <summary className="cursor-pointer text-sm font-bold text-muted">
            Using a shared device? Forget this device
          </summary>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
            This wipes your run from this browser. You&apos;ll start fresh next
            time. This cannot be undone.
          </p>
          <button
            type="button"
            onClick={handleForget}
            disabled={busy !== null}
            className="btn-pop mt-4 bg-peach px-5 py-2.5 text-sm"
          >
            {busy === "forget" ? "Forgetting…" : "Forget this device"}
          </button>
        </details>
      </main>

      <footer className="border-t-2 border-ink bg-cream">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-2 px-5 py-6 text-center text-xs font-semibold text-muted sm:px-8">
          <p>the last human · 7 days. one life. survive the year.</p>
          <p className="text-[11px] tracking-[0.14em]">
            {edition?.status === "completed"
              ? "EDITION COMPLETED"
              : edition
                ? "EDITION LIVE"
                : "NO EDITION ACTIVE YET"}
          </p>
        </div>
      </footer>
      <StayAliveTicker items={handleTicker} />
      <StillAliveCelebration
        open={celebrationRound !== null}
        onClose={closeCelebration}
        roundNumber={celebrationRound ?? currentRoundNumber ?? 1}
        myHumanNumber={participant?.humanNumber ?? null}
        position={
          myCheckInPosition ??
          todayCheckIns?.checkIns.find((row) => row.isMe)?.position ??
          null
        }
        checkIns={todayCheckIns?.checkIns ?? []}
        totalCheckedIn={todayCheckIns?.totalCheckedIn ?? 0}
        shareText={shareText}
      />
    </div>
  );
}
