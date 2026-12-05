"use client";
import { useEffect, useRef } from "react";
import { useLang } from "@/lib/i18n";

const KEYS = ["s1", "s2", "s3", "s4", "s5"] as const;

/** 5-step hire rail (Form → Matches → Demo → Hire → Results): full width on desktop, horizontally scrollable & auto-centred on phones. */
export default function StepRail({ current }: { current: number }) {
  const { t } = useLang();
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = ref.current?.querySelector<HTMLElement>("[aria-current='step']");
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [current]);
  return (
    <nav aria-label="Progress" className="mb-4 -mx-4 sm:mx-0">
      <ol ref={ref} className="no-scrollbar flex snap-x gap-2 overflow-x-auto px-4 py-1 sm:px-0 md:grid md:grid-cols-5 md:gap-1.5 md:overflow-visible lg:gap-2">
        {KEYS.map((k, i) => {
          const n = i + 1, done = n < current, on = n === current;
          return (
            <li key={k} aria-current={on ? "step" : undefined}
              className={`flex min-h-11 shrink-0 snap-center items-center gap-2 rounded-xl border px-3 text-sm font-medium md:shrink md:justify-center md:gap-1.5 md:px-1.5 md:text-xs lg:gap-2 lg:px-3 lg:text-sm ${on ? "border-primary bg-primary text-white" : done ? "border-tier-a/30 bg-tier-a-bg text-tier-a" : "border-border bg-white text-muted"}`}>
              <span className={`num flex h-6 w-6 items-center justify-center rounded-full text-xs ${on ? "bg-white/25" : done ? "bg-tier-a text-white" : "bg-slate-100"}`}>{done ? "✓" : n}</span>
              <span className="whitespace-nowrap">{t(k)}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
