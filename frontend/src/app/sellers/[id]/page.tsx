"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import StepRail from "@/components/StepRail";
import { SellerBadge, TierBadge } from "@/components/Badges";
import { api, type Service } from "@/lib/api";
import { ms, rm } from "@/lib/format";
import { useLang } from "@/lib/i18n";

type Seller = { id: string; name: string; bio: string; badge: string; ssm_number: string | null; services: Service[]; success_rate_30d: number; p95_latency_ms: number | null;
  paid_runs: number; privacy_attestation: string; version_log: { service: string; id: string; version_number: number; status: string; tier: string | null; config_hash: string; created_at: string }[];
  reviews: { author: string; rating: number; text: string }[] };

export default function SellerPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useLang();
  const [s, setS] = useState<Seller | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<Seller>(`/v1/sellers/${id}`).then(setS).catch((e) => setErr(e.message)); }, [id]);
  if (err) return <p role="alert" className="rounded-xl bg-danger-bg p-3 text-danger">{err}</p>;
  if (!s) return <div className="card h-64 animate-pulse bg-slate-100" />;
  return (
    <>
      <StepRail current={3} />
      <button onClick={() => history.back()} className="mb-2 inline-flex min-h-11 items-center text-sm text-primary">‹ {t("back")}</button>
      <div className="card p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-3"><div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-xl font-bold text-primary" aria-hidden="true">{s.name[0]}</div>
          <div><h1 className="text-xl font-bold">{s.name}</h1><div className="mt-1 flex flex-wrap items-center gap-2"><SellerBadge badge={s.badge} />{s.ssm_number && <span className="num text-xs text-muted">SSM {s.ssm_number}</span>}</div></div></div>
        <p className="mt-3 text-sm text-muted">{s.bio}</p>
        <dl className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[["30-day success", `${s.success_rate_30d}%`], ["p95 latency", s.p95_latency_ms ? ms(s.p95_latency_ms) : "—"], ["Paid runs", String(s.paid_runs)], ["Services", String(s.services.length)]].map(([k, v]) => (
            <div key={k} className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-muted">{k}</dt><dd className="num text-lg font-bold">{v}</dd></div>))}
        </dl>
        <p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-muted"><strong>Privacy attestation:</strong> {s.privacy_attestation}</p>
      </div>
      <h2 className="mb-2 mt-6 font-bold">Verified services</h2>
      <ul className="grid gap-3 md:grid-cols-2">{s.services.map((sv) => (
        <li key={sv.slug} className="card p-4"><div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold">{sv.name}</h3><p className="text-xs text-muted">{sv.tagline}</p></div>
          {sv.verified_version && <TierBadge tier={sv.verified_version.tier} score={sv.verified_version.scorecard?.composite_score} />}</div>
          <div className="num mt-2 text-sm text-muted">{rm(sv.price_per_run_sen)}/run{sv.monthly_plan_price_sen ? ` · ${rm(sv.monthly_plan_price_sen, 0)}/mo` : ""}</div>
          <Link href={`/tasks/${sv.category}`} className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary">Compare in category ›</Link></li>))}</ul>
      <h2 className="mb-2 mt-6 font-bold">Version history</h2>
      <div className="card overflow-x-auto"><table className="w-full min-w-[32rem] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-muted"><tr><th className="p-3">Service</th><th className="p-3">Version</th><th className="p-3">Status</th><th className="p-3">Hash</th></tr></thead>
        <tbody>{s.version_log.map((v) => <tr key={v.id} className="border-t border-border"><td className="p-3">{v.service}</td><td className="num p-3">v{v.version_number}</td><td className="p-3"><TierBadge tier={v.tier} status={v.status === "VERIFIED" ? undefined : v.status} /></td><td className="num p-3 text-xs text-muted">{v.config_hash}</td></tr>)}</tbody></table></div>
      <h2 className="mb-2 mt-6 font-bold">Verified SME reviews</h2>
      <ul className="grid gap-3 md:grid-cols-2">{s.reviews.map((r, i) => <li key={i} className="card p-4 text-sm"><div className="text-amber-500" aria-label={`${r.rating} stars`}>{"★".repeat(r.rating)}<span className="text-slate-300">{"★".repeat(5 - r.rating)}</span></div><p className="mt-1">{r.text}</p><p className="mt-1 text-xs text-muted">{r.author} · verified rental</p></li>)}</ul>
    </>
  );
}
