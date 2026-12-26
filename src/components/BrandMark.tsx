export function BrandMark({ className = "h-11 w-11" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-2xl border-2 border-ink bg-gold shadow-[2px_2px_0_var(--color-ink)] ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-[62%] w-[62%]"
        aria-hidden="true"
      >
        <circle
          cx="12"
          cy="8.5"
          r="4"
          fill="#fffdf7"
          stroke="#2b2118"
          strokeWidth="1.8"
        />
        <path
          d="M4.8 20c1.2-3.8 4-5.6 7.2-5.6s6 1.8 7.2 5.6"
          fill="#fffdf7"
          stroke="#2b2118"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="10.4" cy="8.2" r="0.9" fill="#2b2118" />
        <circle cx="13.6" cy="8.2" r="0.9" fill="#2b2118" />
      </svg>
    </span>
  );
}
