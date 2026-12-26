export function SadVisual({
  humanId,
  survivedCount,
  eliminatedRound,
}: {
  humanId: string;
  survivedCount: number;
  eliminatedRound: number;
}) {
  const rain = [36, 72, 108, 144, 180, 216, 252, 288];

  return (
    <section
      aria-label="You were eliminated"
      className="card-pop overflow-hidden bg-[#e9e4da] p-6 text-center sm:p-8"
    >
      <svg
        viewBox="0 0 320 170"
        className="mx-auto w-full max-w-md"
        role="img"
        aria-label="A lone figure standing in the rain"
      >
        <ellipse cx="160" cy="26" rx="150" ry="24" fill="#b8b0a2" />
        <ellipse cx="110" cy="20" rx="70" ry="20" fill="#a79e8f" />
        <ellipse cx="215" cy="18" rx="80" ry="22" fill="#c2baa9" />
        {rain.map((x, i) => (
          <line
            key={x}
            x1={x}
            y1={28 + (i % 3) * 8}
            x2={x - 5}
            y2={48 + (i % 3) * 8}
            stroke="#8fa3b8"
            strokeWidth="3"
            strokeLinecap="round"
            className="rain-line"
            style={{ animationDelay: `${(i % 4) * 0.35}s` }}
          />
        ))}
        {/* bowed figure */}
        <circle cx="160" cy="82" r="15" fill="#d8d2c7" stroke="#2b2118" strokeWidth="2.5" />
        <path d="M152 80 q4 4 8 0" fill="none" stroke="#2b2118" strokeWidth="2" strokeLinecap="round" />
        <path d="M168 80 q4 4 8 0" fill="none" stroke="#2b2118" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M160 97 q-4 22 -10 34 M160 97 q6 20 12 32 M150 131 h-14 M172 129 h14 M158 108 q-14 8 -22 20 M166 106 q14 10 20 22"
          fill="none"
          stroke="#2b2118"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path d="M40 148 h240" stroke="#2b2118" strokeWidth="2.5" strokeLinecap="round" opacity="0.45" />
        <path d="M128 150 q32 -8 64 0" fill="none" stroke="#8fa3b8" strokeWidth="2" opacity="0.6" />
        <path d="M96 142 q4 10 0 16 q-4 -6 0 -16" fill="#8fa3b8" opacity="0.8" />
        <path d="M228 140 q4 10 0 16 q-4 -6 0 -16" fill="#8fa3b8" opacity="0.8" />
      </svg>

      <p className="font-display text-4xl font-extrabold text-ink/45 line-through sm:text-5xl">
        {humanId}
      </p>
      <h2 className="mt-3 text-3xl font-extrabold text-ink">
        You didn&apos;t make it.
      </h2>
      <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-muted">
        The world kept spinning without you this year. You survived{" "}
        <strong className="text-ink">{survivedCount} of 7 days</strong> and
        missed Day {eliminatedRound} — and in this game, one missed day is
        forever.
      </p>
      <p className="mt-4 text-xs font-extrabold tracking-[0.22em] text-muted">
        ELIMINATED · NO REVIVAL · SEE YOU NEXT EDITION
      </p>
    </section>
  );
}
