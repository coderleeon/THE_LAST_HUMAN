import { useCallback, useEffect, useState } from "react";
import { Notice } from "@/components/Notice";
import { TopBar } from "@/components/TopBar";
import { fetchSurvivors } from "@/lib/api";
import { formatHumanId } from "@/lib/format";
import { useDocumentTitle, useLiveRefresh } from "@/lib/hooks";
import { Link } from "@/lib/router";
import type { SurvivorsState } from "@/lib/types";

export function SurvivorsPage() {
  useDocumentTitle("Hall of Survivors — The Last Human");
  const [state, setState] = useState<SurvivorsState | null>(null);
  const [loadError, setLoadError] = useState(false);

  const load = useCallback(async () => {
    try {
      const next = await fetchSurvivors();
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

  const edition = state?.edition ?? null;
  const counts = state?.counts ?? {
    totalRegistered: 0,
    alive: 0,
    eliminated: 0,
    survivors: 0,
  };
  const survivors = state?.survivors ?? [];

  return (
    <div className="flex min-h-svh flex-col">
      <div className="border-b-2 border-ink bg-gold-soft">
        <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-2.5 text-xs font-bold sm:px-8">
          <span>Everyone who survives all seven days lands here.</span>
          <span className="rounded-full border-2 border-ink bg-paper px-3 py-0.5 text-[11px] tracking-[0.08em]">
            {counts.survivors} SURVIVORS
          </span>
        </div>
      </div>

      <TopBar />

      <main
        id="main"
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-5 pb-16 pt-8 sm:px-8 sm:pt-12"
      >
        <section className="text-center">
          <p className="text-xs font-extrabold tracking-[0.24em] text-muted">
            HALL OF SURVIVORS
          </p>
          <h1 className="mt-3 text-4xl font-extrabold sm:text-6xl">
            They showed up. Every day.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-7 text-muted">
            {edition
              ? `${edition.editionLabel}${edition.kind === "beta" ? " (beta)" : ""} — ${counts.totalRegistered} joined, ${counts.eliminated} eliminated, ${counts.survivors} survived all 7.`
              : "No edition has run yet. Survivors will be listed here by Human ID."}
          </p>
        </section>

        {loadError && state === null ? (
          <Notice tone="error">
            Couldn&apos;t load the Hall of Survivors right now. We&apos;ll try
            again automatically.
          </Notice>
        ) : null}

        {loadError && state !== null ? (
          <Notice tone="error">
            Live updates are paused — retrying automatically.
          </Notice>
        ) : null}

        {state === null && !loadError ? (
          <p className="text-center text-sm font-bold text-muted">
            Loading the Hall of Survivors…
          </p>
        ) : survivors.length > 0 ? (
          <section
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
            aria-label="Survivors"
          >
            {survivors.map((survivor) => (
              <article
                key={survivor.humanNumber}
                className="card-pop bg-mint p-6 text-center"
              >
                <p className="font-display text-3xl font-extrabold">
                  {formatHumanId(survivor.humanNumber)}
                </p>
                <p className="mt-1 text-xs font-extrabold tracking-[0.18em]">
                  SURVIVOR · 7/7 DAYS
                </p>
              </article>
            ))}
          </section>
        ) : state !== null ? (
          <section className="card-pop bg-gold-soft px-6 py-12 text-center">
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              No survivors yet.
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-ink/80">
              Nobody has finished all seven days in this edition yet. Be the
              first: join, get your Human ID, and check in every day.
            </p>
            <Link
              href="/play"
              className="btn-pop mt-6 inline-block bg-gold px-6 py-3 text-sm"
            >
              Join the run →
            </Link>
          </section>
        ) : null}
      </main>

      <footer className="border-t-2 border-ink bg-cream">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-2 px-5 py-6 text-center text-xs font-semibold text-muted sm:px-8">
          <p>the last human · hall of survivors</p>
          <p className="text-[11px] tracking-[0.14em]">
            {edition && edition.status === "completed"
              ? "EDITION COMPLETED"
              : "SURVIVORS · 7/7 DAYS"}
          </p>
        </div>
      </footer>
    </div>
  );
}
