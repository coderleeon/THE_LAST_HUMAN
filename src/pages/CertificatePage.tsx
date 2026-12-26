import { useCallback, useEffect, useState } from "react";
import { PrintButton } from "@/components/PrintButton";
import { TopBar } from "@/components/TopBar";
import { fetchCertificate } from "@/lib/api";
import { useSession } from "@/lib/auth";
import { formatDate, formatHumanId } from "@/lib/format";
import { useDocumentTitle } from "@/lib/hooks";
import { Link, navigate } from "@/lib/router";
import type { CertificateState } from "@/lib/types";

export function CertificatePage() {
  useDocumentTitle("Survivor Certificate — The Last Human");
  const { loading: sessionLoading, hasSession } = useSession();
  const [state, setState] = useState<CertificateState | null>(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!sessionLoading && !hasSession) {
      navigate("/", { replace: true });
    }
  }, [sessionLoading, hasSession]);

  const load = useCallback(async () => {
    try {
      const next = await fetchCertificate();
      setState(next);

      if (!next.authenticated) {
        navigate("/", { replace: true });
        return;
      }
      if (
        !next.edition ||
        !next.participant ||
        next.participant.status !== "survivor"
      ) {
        navigate("/play", { replace: true });
      }
    } catch {
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    if (hasSession) {
      void load();
    }
  }, [hasSession, load]);

  if (
    sessionLoading ||
    !hasSession ||
    !state ||
    !state.edition ||
    !state.participant
  ) {
    return (
      <div className="flex min-h-svh flex-col">
        <TopBar
          right={
            <span className="rounded-full bg-ink px-4 py-1.5 text-[11px] font-extrabold tracking-[0.12em] text-paper">
              SURVIVOR CERTIFICATE
            </span>
          }
        />
        <main
          id="main"
          className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center gap-4 px-5 py-16 text-center"
        >
          {loadError ? (
            <>
              <p className="text-sm font-bold text-muted">
                Couldn&apos;t load your certificate right now.
              </p>
              <button
                type="button"
                onClick={() => void load()}
                className="btn-pop bg-gold px-6 py-3 text-sm"
              >
                Try again
              </button>
            </>
          ) : (
            <p className="text-sm font-bold text-muted">
              Loading your certificate…
            </p>
          )}
        </main>
      </div>
    );
  }

  const { edition, participant } = state;
  const xHandle = state.xHandle ?? null;

  return (
    <div className="flex min-h-svh flex-col">
      <TopBar
        right={
          <span className="rounded-full bg-ink px-4 py-1.5 text-[11px] font-extrabold tracking-[0.12em] text-paper">
            SURVIVOR CERTIFICATE
          </span>
        }
      />

      <main
        id="main"
        className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center gap-8 px-5 pb-16 pt-8 sm:px-8 sm:pt-12"
      >
        <section className="card-pop w-full bg-paper px-6 py-12 text-center sm:px-12">
          <p className="text-xs font-extrabold tracking-[0.3em] text-muted">
            THE LAST HUMAN
          </p>
          <h1 className="mt-4 text-4xl font-extrabold sm:text-5xl">
            Official Survivor
          </h1>
          <p className="mx-auto mt-4 max-w-md text-base leading-7 text-muted">
            Checked in every day for seven days. Missed none. Survived.
          </p>

          <div className="mx-auto mt-8 max-w-sm rounded-2xl border-2 border-ink bg-gold-soft px-6 py-6 shadow-[4px_4px_0_var(--color-ink)]">
            <p className="text-[11px] font-extrabold tracking-[0.22em]">
              HUMAN ID
            </p>
            <p className="mt-1 font-display text-5xl font-extrabold">
              {formatHumanId(participant.humanNumber)}
            </p>
          </div>

          <dl className="mx-auto mt-8 grid max-w-md gap-3 text-left text-sm">
            <div className="flex items-center justify-between gap-4 rounded-xl border-2 border-ink/15 bg-cream px-4 py-3">
              <dt className="font-bold text-muted">Edition</dt>
              <dd className="text-right font-extrabold">
                {edition.editionLabel}
                {edition.kind === "beta" ? " (beta)" : ""}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl border-2 border-ink/15 bg-cream px-4 py-3">
              <dt className="font-bold text-muted">Run</dt>
              <dd className="text-right font-extrabold">
                {formatDate(edition.startsAt)} → {formatDate(edition.endsAt)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl border-2 border-ink/15 bg-cream px-4 py-3">
              <dt className="font-bold text-muted">Check-ins</dt>
              <dd className="text-right font-extrabold">7 / 7 days</dd>
            </div>
            {xHandle ? (
              <div className="flex items-center justify-between gap-4 rounded-xl border-2 border-ink/15 bg-cream px-4 py-3">
                <dt className="font-bold text-muted">X handle</dt>
                <dd className="text-right font-extrabold">
                  <a
                    href={`https://x.com/${xHandle}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-berry underline underline-offset-4"
                  >
                    @{xHandle}
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>
        </section>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <PrintButton />
          <Link
            href="/survivors"
            className="btn-pop bg-paper px-6 py-3 text-sm"
          >
            Hall of Survivors →
          </Link>
          <Link href="/play" className="btn-pop bg-paper px-6 py-3 text-sm">
            My run
          </Link>
        </div>
      </main>

      <footer className="border-t-2 border-ink bg-cream">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center gap-2 px-5 py-6 text-center text-xs font-semibold text-muted sm:px-8">
          <p>the last human · 7 days. one life. survive the year.</p>
          <p className="text-[11px] tracking-[0.14em]">SURVIVOR CERTIFICATE</p>
        </div>
      </footer>
    </div>
  );
}
