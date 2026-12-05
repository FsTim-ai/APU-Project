"use client";
import Link from "next/link";
import { TierBadge } from "@/components/Badges";
import type { Match } from "@/lib/api";

const SEG: Record<string, string> = { CNY: "RMB", ZH: "中文", MANGLISH: "Manglish" };

type Props = {
  match: Match;
  reason: string;
  demoHref: string;
  hiring: boolean;
  onPortfolio: () => void;
  onHire: () => void;
};

/** One ranked freelancer for this batch: accuracy on *this* data, the task's price range, and why. */
export default function MatchCard({ match: m, reason, demoHref, hiring, onPortfolio, onHire }: Props) {
  const hosted = m.privacy_tier === "PLATFORM_ENFORCED";
  const unknownPct = Math.round(m.unknown_share * 100);
  return (
    <article className={`card relative overflow-hidden p-4 sm:p-5 ${m.is_top ? "border-2 border-accent shadow-md" : ""}`} aria-label={`${m.name}${m.is_top ? ", top pick" : ""}`}>
      {m.is_top && <span className="pill absolute right-0 top-0 rounded-none rounded-bl-xl bg-accent px-3 py-1.5 text-cream-50">★ Top pick for your batch</span>}
      <div className="flex flex-wrap items-start gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1">
          <h3 className="pr-36 text-lg font-bold leading-tight">{m.name}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <TierBadge tier={m.tier} />
            <span className={`pill ${hosted ? "bg-primary-soft text-primary" : "bg-warning-bg text-warning"}`}>{hosted ? "Platform-Enforced privacy" : "Self-Declared privacy"}</span>
          </div>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Expected accuracy on your batch</p>
          <p className="num text-3xl font-bold leading-none">{m.expected_accuracy == null ? "—" : `${Math.round(m.expected_accuracy)}%`}</p>
          {unknownPct > 0 && <p className="text-xs text-warning">Accuracy unknown on {unknownPct}%</p>}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <p className="text-sm">{reason}</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {Object.entries(m.segment_scores).map(([s, v]) => <li key={s} className="pill num bg-slate-100 text-muted">{SEG[s] ?? s} {Math.round(v)}%</li>)}
          </ul>
          {m.evidence.length > 0 && <details className="mt-2 text-xs text-muted"><summary className="cursor-pointer font-medium">Evidence ({m.evidence.length})</summary>
            <ul className="mt-1 list-disc pl-5">{m.evidence.map((e) => <li key={e}>{e}</li>)}</ul></details>}
        </div>
        <div className="rounded-xl bg-slate-50 p-3 text-right">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Price for this task</p>
          <p className="num text-lg font-bold">{m.quote.display.min} – {m.quote.display.max}</p>
          <p className="num text-xs text-muted">likely <strong className="text-foreground">{m.quote.display.likely}</strong> · {m.quote.basis}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
        <button type="button" className="btn-ghost min-h-10" onClick={onPortfolio}>Portfolio</button>
        <Link href={`/sellers/${m.seller_id}`} className="btn-ghost min-h-10">Seller profile</Link>
        <Link href={demoHref} className="btn-ghost min-h-10">Demo on your item 1</Link>
        <button type="button" className={`${m.is_top ? "btn-cta" : "btn-primary"} ml-auto min-h-10`} onClick={onHire} disabled={hiring}>
          {hiring ? "Holding…" : `Hire · hold up to ${m.quote.display.max}`}</button>
      </div>
    </article>
  );
}
