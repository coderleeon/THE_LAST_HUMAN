import type { ReactNode } from "react";

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "success" | "error";
  children: ReactNode;
}) {
  const toneClass =
    tone === "success"
      ? "border-ink bg-mint text-ink"
      : tone === "error"
        ? "border-ink bg-peach text-ink"
        : "border-ink bg-gold-soft text-ink";

  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-2xl border-2 px-4 py-3 text-sm font-semibold shadow-[3px_3px_0_var(--color-ink)] ${toneClass}`}
    >
      {children}
    </div>
  );
}
