import { useEffect } from "react";
import type { CSSProperties } from "react";
import { CopyShareButton } from "@/components/CopyShareButton";
import { formatHumanId, streakBadge } from "@/lib/format";
import { countryName } from "@/lib/ticker";
import type { TodayCheckIn } from "@/lib/types";

const CONFETTI_COLORS = [
  "var(--color-gold)",
  "var(--color-berry)",
  "var(--color-mint)",
  "var(--color-peach)",
  "var(--color-paper)",
];

const CONFETTI = Array.from({ length: 30 }, (_, index) => ({
  left: `${(index * 37 + 6) % 100}%`,
  delay: `${((index * 13) % 12) * 0.06}s`,
  duration: `${1.9 + ((index * 7) % 10) * 0.08}s`,
  dx: `${(index % 2 === 0 ? 1 : -1) * (14 + ((index * 11) % 70))}px`,
  rot: `${(index % 2 === 0 ? 1 : -1) * (240 + ((index * 29) % 520))}deg`,
  size: 8 + ((index * 5) % 9),
  color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
  round: index % 3 === 0,
}));

function countryLabel(code: string | null): string {
  return countryName(code) ?? "Somewhere on Earth";
}

function buildRows(
  checkIns: TodayCheckIn[],
  myHumanNumber: number | null,
  position: number | null,
): TodayCheckIn[] {
  if (
    myHumanNumber === null ||
    checkIns.some((row) => row.isMe) ||
    checkIns.some((row) => row.humanNumber === myHumanNumber)
  ) {
    return checkIns;
  }
  const maxPosition = checkIns.reduce(
    (highest, row) => Math.max(highest, row.position),
    0,
  );
  return [
    ...checkIns,
    {
      position: position ?? maxPosition + 1,
      humanNumber: myHumanNumber,
      countryCode: null,
      checkedInAt: Date.now(),
      isMe: true,
    },
  ].sort((a, b) => a.position - b.position);
}

export function StillAliveCelebration({
  open,
  onClose,
  roundNumber,
  myHumanNumber,
  position,
  checkIns,
  totalCheckedIn,
  shareText,
}: {
  open: boolean;
  onClose: () => void;
  roundNumber: number;
  myHumanNumber: number | null;
  position: number | null;
  checkIns: TodayCheckIn[];
  totalCheckedIn: number;
  shareText: string;
}) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const rows = buildRows(checkIns, myHumanNumber, position);
  const total = Math.max(totalCheckedIn, rows.length);
  const myPosition = rows.find((row) => row.isMe)?.position ?? position;

  return (
    <div
      className="animate-modal-fade fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-ink/75 px-4 py-6 backdrop-blur-[2px]"
      role="presentation"
      onClick={onClose}
    >
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        {CONFETTI.map((piece, index) => (
          <span
            key={index}
            className="animate-confetti absolute top-0 block border border-ink/40"
            style={
              {
                left: piece.left,
                width: piece.size,
                height: piece.round ? piece.size : Math.round(piece.size * 0.45),
                backgroundColor: piece.color,
                borderRadius: piece.round ? "9999px" : "2px",
                animationDelay: piece.delay,
                animationDuration: piece.duration,
                "--confetti-dx": piece.dx,
                "--confetti-rot": piece.rot,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="celebration-title"
        onClick={(event) => event.stopPropagation()}
        className="card-pop animate-celebrate-pop relative my-auto w-full max-w-lg overflow-hidden bg-paper"
      >
        <div className="relative border-b-2 border-ink bg-gold px-6 py-3 pr-16 text-center">
          <p className="text-[11px] font-extrabold tracking-[0.2em]">
            DAY {roundNumber} · CHECK-IN CONFIRMED · {streakBadge(roundNumber)}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close celebration"
            className="absolute right-3 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border-2 border-ink bg-paper text-base font-extrabold leading-none shadow-[2px_2px_0_var(--color-ink)] transition-transform hover:-translate-y-[calc(50%+1px)]"
          >
            ✕
          </button>
        </div>

        <div className="px-5 py-6 text-center sm:px-8 sm:py-7">
          <h2
            id="celebration-title"
            className="font-display text-4xl font-extrabold leading-[0.95] sm:text-5xl"
          >
            YESSS!
            <span className="mt-1 block text-berry">
              You decided to stay alive.
            </span>
          </h2>
          <p className="mx-auto mt-4 max-w-md text-base font-semibold leading-7 text-ink/80">
            Congrats, buddy —{" "}
            {myHumanNumber !== null ? (
              <>
                Human{" "}
                <span className="font-extrabold text-ink">
                  {formatHumanId(myHumanNumber)}
                </span>{" "}
                is
              </>
            ) : (
              "you are"
            )}{" "}
            still in the game.
          </p>

          <p className="mx-auto mt-3 inline-block rounded-full border-2 border-ink bg-mint px-4 py-1 text-xs font-extrabold tracking-[0.06em]">
            {myPosition !== null ? `You checked in #${myPosition} today` : "You're on today's wall"}
            {" · "}
            {total === 1
              ? "1 human has decided to stay alive"
              : `${total} humans have decided to stay alive`}
          </p>

          <div className="mt-6 rounded-2xl border-2 border-ink bg-cream p-3 text-left sm:p-4">
            <div className="flex items-center justify-between gap-2 px-1 pb-2">
              <p className="text-[11px] font-extrabold tracking-[0.16em]">
                WHO DECIDED TO STAY ALIVE TODAY
              </p>
              <span className="shrink-0 rounded-full border-2 border-ink bg-gold px-2.5 py-0.5 text-[11px] font-extrabold">
                {total}
              </span>
            </div>
            {rows.length > 0 ? (
              <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
                {rows.map((row) => (
                  <li
                    key={`${row.position}-${row.humanNumber}`}
                    className={`flex items-center gap-3 rounded-xl border-2 px-3 py-2 ${
                      row.isMe
                        ? "border-ink bg-mint shadow-[2px_2px_0_var(--color-ink)]"
                        : "border-ink/15 bg-paper"
                    }`}
                  >
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-gold text-[11px] font-extrabold">
                      #{row.position}
                    </span>
                    <span className="font-display text-lg font-extrabold">
                      {formatHumanId(row.humanNumber)}
                    </span>
                    {row.isMe ? (
                      <span className="rounded-full border border-ink bg-paper px-2 py-0.5 text-[10px] font-extrabold tracking-[0.12em]">
                        YOU
                      </span>
                    ) : null}
                    <span className="ml-auto truncate text-xs font-bold text-muted">
                      {countryLabel(row.countryCode)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border-2 border-dashed border-ink/25 bg-paper/70 px-3 py-4 text-center text-sm font-semibold text-muted">
                The wall is filling up — you&apos;re the first one here.
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onClose}
              className="btn-pop bg-gold px-6 py-3 text-sm"
            >
              Back to my run
            </button>
            <CopyShareButton text={shareText} />
          </div>
        </div>
      </div>
    </div>
  );
}
