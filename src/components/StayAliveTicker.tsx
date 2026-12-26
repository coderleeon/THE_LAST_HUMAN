import { useEffect, useState } from "react";
import type { TickerItem } from "@/lib/ticker";

/**
 * Small rotating social-proof pill: one message every 3 seconds, e.g.
 * "Someone from Brazil wants to stay alive".
 */
export function StayAliveTicker({
  items,
  onActiveChange,
}: {
  items: TickerItem[];
  onActiveChange?: (countryCode: string | null) => void;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1) {
      return;
    }
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % items.length);
    }, 3000);
    return () => window.clearInterval(id);
  }, [items.length]);

  useEffect(() => {
    onActiveChange?.(items[index % items.length]?.countryCode ?? null);
  }, [index, items, onActiveChange]);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4">
      <p
        key={index}
        className="animate-ticker-in flex items-center gap-2 rounded-full border-2 border-ink bg-paper px-4 py-2 text-xs font-bold shadow-[3px_3px_0_var(--color-ink)] sm:text-sm"
        role="status"
      >
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-full border border-ink bg-berry"
        />
        {items[index % items.length]?.text}
      </p>
    </div>
  );
}
