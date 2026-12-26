import type { ReactNode } from "react";
import { Link } from "@/lib/router";
import { BrandMark } from "./BrandMark";

export function TopBar({ right }: { right?: ReactNode }) {
  return (
    <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
      <Link
        href="/"
        className="flex items-center gap-3 font-display text-lg font-extrabold tracking-tight text-ink"
      >
        <BrandMark className="h-10 w-10" />
        <span>the last human</span>
      </Link>
      <span className="flex items-center gap-3">
        <Link
          href="/survivors"
          className="hidden text-sm font-extrabold text-ink underline-offset-4 hover:underline sm:inline"
        >
          Hall of Survivors
        </Link>
        {right ?? (
          <span className="rounded-full bg-ink px-4 py-1.5 text-[11px] font-extrabold tracking-[0.12em] text-paper">
            DEC 25–31 · UTC
          </span>
        )}
      </span>
    </header>
  );
}
