"use client";
import Link from "next/link";
import { PrivacyBadge, SellerBadge, SourceBadge, TierBadge } from "./Badges";
import { ms, rm, LANG_LABEL } from "@/lib/format";
import type { Service } from "@/lib/api";
import { useLang } from "@/lib/i18n";

type Props = { services: Service[]; selected: string[]; onToggle: (id: string) => void; onEvidence: (s: Service) => void };

function Check({ s, selected, onToggle, disabled }: { s: Service; selected: boolean; onToggle: () => void; disabled: boolean }) {
  return (
    <label className={`flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-lg ${disabled ? "opacity-40" : "hover:bg-slate-100"}`}>
      <input type="checkbox" className="h-5 w-5 accent-blue-600" checked={selected} disabled={disabled} onChange={onToggle} aria-label={`Select ${s.name} for comparison`} />
    </label>
  );
}

const Langs = ({ s }: { s: Service }) => {
  const lb = s.verified_version?.scorecard?.language_breakdown ?? {};
  return <div className="mt-1 flex flex-wrap gap-1">{Object.entries(lb).map(([k, v]) => <span key={k} className="num rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-muted">{LANG_LABEL[k] ?? k} {Math.round(v)}%</span>)}</div>;
};

function Price({ s }: { s: Service }) {
  return <div className="num text-sm"><div className="font-semibold">{rm(s.price_per_run_sen)}<span className="text-muted">/run</span></div>
    {s.monthly_plan_price_sen ? <div className="text-muted">{rm(s.monthly_plan_price_sen, 0)}/mo · {s.monthly_plan_quota} runs</div> : <div className="text-muted">Pay-per-use only</div>}</div>;
}

export default function TrustMatrix({ services, selected, onToggle, onEvidence }: Props) {
  const { t } = useLang();
  const full = selected.length >= 3;
  return (
    <>
      {/* Desktop / large tablet: true matrix */}
      <div className="card hidden overflow-hidden lg:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted">
            <tr><th className="w-12 p-3"><span className="sr-only">Select</span></th><th className="p-3">Service & seller</th><th className="p-3">{t("quality")}</th><th className="p-3">{t("sources")}</th><th className="p-3">{t("privacy")}</th><th className="p-3">{t("pricing")}</th></tr>
          </thead>
          <tbody>
            {services.map((s) => { const v = s.verified_version!, sc = v.scorecard!; const sel = selected.includes(v.id); return (
              <tr key={s.slug} className={`border-t border-border align-top ${sel ? "bg-blue-50/50" : ""}`}>
                <td className="p-2"><Check s={s} selected={sel} onToggle={() => onToggle(v.id)} disabled={!sel && full} /></td>
                <td className="p-3"><div className="font-semibold">{s.name}</div><div className="text-xs text-muted">{s.tagline}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2"><Link href={`/sellers/${s.seller.id}`} className="text-xs font-medium text-primary underline-offset-2 hover:underline">{s.seller.name}</Link><SellerBadge badge={s.seller.badge} /></div>
                  {s.latest_version && <div className="mt-1"><TierBadge tier={null} status={s.latest_version.status} /> <span className="text-xs text-muted">v{s.latest_version.version_number} pending</span></div>}</td>
                <td className="p-3"><button onClick={() => onEvidence(s)} className="text-left" aria-label={`Evidence for ${s.name}`}><TierBadge tier={v.tier} score={sc.composite_score} /><div className="num mt-1 text-xs text-muted">{sc.passed_cases}/{sc.total_cases} cases · p95 {ms(sc.latency_p95_ms)}</div></button><Langs s={s} /></td>
                <td className="p-3"><SourceBadge s={s} faith={sc.citation_faithfulness_score} /></td>
                <td className="p-3"><PrivacyBadge v={v} /><div className="mt-1 text-xs text-muted">{v.privacy.zero_data_retention ? "SG storage · Zero retention" : "Seller-managed API"}</div>{s.pii_shield_recommended && <div className="mt-1 text-xs text-warning">PII mask available</div>}</td>
                <td className="p-3"><Price s={s} /></td>
              </tr>); })}
          </tbody>
        </table>
      </div>

      {/* Phone & small tablet: stacked cards with a 1/2-column pillar grid */}
      <ul className="space-y-3 lg:hidden">
        {services.map((s) => { const v = s.verified_version!, sc = v.scorecard!; const sel = selected.includes(v.id); return (
          <li key={s.slug} className={`card p-4 ${sel ? "ring-2 ring-primary" : ""}`}>
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1"><h3 className="font-bold">{s.name}</h3><p className="text-xs text-muted">{s.tagline}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2"><Link href={`/sellers/${s.seller.id}`} className="text-xs font-medium text-primary underline">{s.seller.name}</Link><SellerBadge badge={s.seller.badge} /></div></div>
              <Check s={s} selected={sel} onToggle={() => onToggle(v.id)} disabled={!sel && full} />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-slate-50 p-3"><div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-muted">{t("quality")}</div>
                <button onClick={() => onEvidence(s)} className="min-h-11 text-left"><TierBadge tier={v.tier} score={sc.composite_score} /><div className="num mt-1 text-xs text-muted">{sc.passed_cases}/{sc.total_cases} cases · p95 {ms(sc.latency_p95_ms)}</div><div className="text-xs font-medium text-primary">{t("evidence")} ›</div></button><Langs s={s} /></div>
              <div className="rounded-xl bg-slate-50 p-3"><div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-muted">{t("sources")}</div><SourceBadge s={s} faith={sc.citation_faithfulness_score} /></div>
              <div className="rounded-xl bg-slate-50 p-3"><div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-muted">{t("privacy")}</div><PrivacyBadge v={v} /><div className="mt-1 text-xs text-muted">{v.privacy.zero_data_retention ? "SG storage · Zero retention" : "Seller-managed API"}</div></div>
              <div className="rounded-xl bg-slate-50 p-3"><div className="mb-1 text-[11px] font-bold uppercase tracking-wide text-muted">{t("pricing")}</div><Price s={s} /></div>
            </div>
          </li>); })}
      </ul>
    </>
  );
}
