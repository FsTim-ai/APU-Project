"use client";
import Link from "next/link";
import type { Service } from "@/lib/api";
import { perItem } from "@/lib/format";

type Props = { service: Service | null; error: string | null };

/** Pricing card for a benchmark-verified freelancer: charged per task by tokens used, so the honest number is a
 *  likely price per item and the real quote comes from the job form. No plans, no rent, no monthly fee. */
export default function HireCard({ service, error }: Props) {
  if (!service) {
    return <aside className="card p-5" aria-busy={!error}>{error ? <p role="alert" className="text-sm text-danger">{error}</p> : <div className="h-40 animate-pulse rounded-xl bg-slate-100" />}</aside>;
  }
  const v = service.verified_version;
  return (
    <aside id="plans" className="card scroll-mt-24 p-5 lg:sticky lg:top-24" aria-label="Price for a job">
      <h2 className="text-lg font-bold">Hire for a job</h2>
      <p className="num mt-2 text-2xl font-bold">{perItem(service.item_likely_sen)}</p>
      <p className="text-xs text-muted">likely, from {v?.scorecard?.total_cases ?? 0} measured benchmark runs</p>
      <ul className="mt-4 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
        <li>Charged per task by the tokens it actually uses ({service.rate_sen_per_1k} sen per 1K tokens).</li>
        <li>Your job form gets an exact min – max price first; the max is held, unused money comes back.</li>
        <li>About 1 in 50 tasks needs more than the max; it pauses and asks you before spending more.</li>
      </ul>
      <div className="mt-4 grid gap-2">
        <Link className="btn-cta min-h-12 text-base" href={`/hire?category=${service.category}`}>Start a job →</Link>
        <a href="#demo" className="btn-ghost">Try Demo</a>
      </div>
      <p className="mt-3 text-center text-[11px] text-muted">Payments are simulated — no real money is charged.</p>
    </aside>
  );
}
