"use client";
import { useCallback, useEffect, useState } from "react";
import { SellerBadge, SimBanner, TierBadge } from "@/components/Badges";
import { api, ApiError, type Service, type Version } from "@/lib/api";
import { perItem, rm } from "@/lib/format";

type Earn = { gross_sen: number; platform_fee_sen: number; inference_recovery_sen: number; net_earned_sen: number; paid_out_sen: number; withdrawable_sen: number; paid_runs: number };
type Overview = { seller: { id: string; name: string; verification_badge: string }; earnings: Earn; verification_fee_sen: number;
  services: (Service & { rate_floor_sen_per_1k: number; config: { system_prompt?: string; webhook_url?: string; temperature?: number }; versions: Version[] })[] };

export default function Developer() {
  const [sellers, setSellers] = useState<{ id: string; name: string }[]>([]);
  const [sid, setSid] = useState("org-arif");
  const [ov, setOv] = useState<Overview | null>(null);
  const [edit, setEdit] = useState<Record<string, string>>({});
  const [rates, setRates] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(() => api<Overview>("/v1/developer/overview", { seller: sid }).then(setOv).catch((e) => setMsg({ kind: "err", text: e.message })), [sid]);
  useEffect(() => { api<{ id: string; name: string }[]>("/v1/developer/sellers").then(setSellers).catch(() => {}); }, []);
  useEffect(() => { load(); }, [load]);

  async function act<T>(key: string, fn: () => Promise<T>, ok: (r: T) => string) {
    setBusy(key); setMsg(null);
    try { const r = await fn(); setMsg({ kind: "ok", text: ok(r) }); await load(); } catch (e) { setMsg({ kind: "err", text: e instanceof ApiError ? e.message : "Failed" }); } finally { setBusy(null); }
  }
  const save = (s: Overview["services"][number]) => act(s.slug, () => api<any>(`/v1/developer/services/${s.slug}/edit`, { method: "POST", seller: sid,
    body: JSON.stringify(s.execution_mode === "HOSTED" ? { system_prompt: edit[s.slug] } : { webhook_url: edit[s.slug] }) }), (r) => r.message);
  const saveRate = (s: Overview["services"][number]) => act(`rate-${s.slug}`, () => api<any>(`/v1/developer/services/${s.slug}/edit`, { method: "POST", seller: sid,
    body: JSON.stringify({ rate_sen_per_1k: Number(rates[s.slug]) }) }), (r) => { setRates((x) => { const { [s.slug]: _, ...rest } = x; return rest; }); return r.message; });
  const verify = (v: Version) => act(v.id, () => api<any>(`/v1/developer/versions/${v.id}/verify`, { method: "POST", seller: sid }), (r) => `Verified as ${r.version.tier}. Fee: ${rm(r.fee_charged_sen)} (simulated).`);
  const payout = () => act("payout", () => api<any>("/v1/developer/payout/simulate", { method: "POST", seller: sid }), (r) => `Simulated FPX payout of ${rm(r.paid_out_sen)}.`);

  const e = ov?.earnings;
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3"><h1 className="text-xl font-bold">Developer Studio</h1>
        <label className="ml-auto flex items-center gap-2 text-sm"><span className="text-muted">Seller</span><select className="input w-auto" value={sid} onChange={(x) => { setSid(x.target.value); setOv(null); }}>{sellers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label></div>
      <SimBanner text="SIMULATION — verification fees and payouts are not real transactions" />
      {msg && <p role={msg.kind === "err" ? "alert" : "status"} className={`mt-3 rounded-xl p-3 text-sm font-medium ${msg.kind === "err" ? "bg-danger-bg text-danger" : "bg-tier-a-bg text-tier-a"}`}>{msg.text}</p>}
      {!ov ? <div className="card mt-4 h-48 animate-pulse bg-slate-100" /> : <>
        <section className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Earnings">
          {[["Gross sales", e!.gross_sen], ["Commission & compute", e!.platform_fee_sen + e!.inference_recovery_sen], ["Net earned", e!.net_earned_sen], ["Withdrawable", e!.withdrawable_sen]].map(([k, v]) => (
            <div key={k as string} className="card p-3 sm:p-4"><div className="text-xs text-muted">{k}</div><div className="num text-lg font-bold sm:text-2xl">{rm(v as number)}</div></div>))}
        </section>
        <div className="mt-3 flex flex-wrap items-center gap-3"><button className="btn-primary" onClick={payout} disabled={busy === "payout" || !e!.withdrawable_sen}>Simulate FPX Payout</button><span className="text-sm text-muted">{e!.paid_runs} paid runs · <SellerBadge badge={ov.seller.verification_badge} /></span></div>

        <h2 className="mb-2 mt-6 font-bold">Your services</h2>
        <div className="grid gap-4 xl:grid-cols-2">
          {ov.services.map((s) => { const latest = s.versions[s.versions.length - 1]; const need = latest.status !== "VERIFIED"; const field = s.execution_mode === "HOSTED" ? "System prompt" : "Webhook URL";
            return (<article key={s.slug} className="card p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold">{s.name}</h3><p className="text-xs text-muted">{s.execution_mode === "HOSTED" ? "Platform-hosted" : "External webhook"} · {s.rate_sen_per_1k} sen / 1K tokens ({perItem(s.item_likely_sen)})</p></div>
              <TierBadge tier={latest.tier} score={latest.scorecard?.composite_score} status={need ? latest.status : undefined} /></div>
              <ul className="num mt-2 space-y-0.5 text-xs text-muted">{s.versions.map((v) => <li key={v.id}>v{v.version_number} · {v.config_hash} · {v.status}</li>)}</ul>
              <div className="mt-3 flex flex-wrap items-end gap-2">
                <label className="text-sm font-medium">Your rate (sen per 1K tokens)
                  <input className="input num mt-1 w-32" type="number" min={s.rate_floor_sen_per_1k} step="1" value={rates[s.slug] ?? String(s.rate_sen_per_1k)}
                    onChange={(x) => setRates({ ...rates, [s.slug]: x.target.value })} /></label>
                <button className="btn-ghost" disabled={busy === `rate-${s.slug}` || rates[s.slug] === undefined || !(Number(rates[s.slug]) >= 1)} onClick={() => saveRate(s)}>Save rate</button>
                <span className="pb-2 text-xs text-muted">Floor {s.rate_floor_sen_per_1k} sen (AI cost × safety factor). Quotes already given keep their rate.</span>
              </div>
              <label className="mt-3 block text-sm font-medium">{field}
                <textarea className="input mt-1 min-h-20 text-sm" value={edit[s.slug] ?? (s.execution_mode === "HOSTED" ? s.config.system_prompt : s.config.webhook_url) ?? ""} onChange={(x) => setEdit({ ...edit, [s.slug]: x.target.value })} /></label>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row"><button className="btn-ghost" disabled={busy === s.slug || edit[s.slug] === undefined} onClick={() => save(s)}>Save as new version</button>
                <button className="btn-cta" disabled={!need || busy === latest.id} onClick={() => verify(latest)}>{busy === latest.id ? "Benchmarking…" : `Run Verification (${latest.version_number > 1 ? rm(ov.verification_fee_sen) + " sim. fee" : "free first check"})`}</button></div>
              <p className="mt-2 text-xs text-muted">Changing prompt or URL resets the badge to “Re-test Required” until the 20-case hidden benchmark passes.</p></article>); })}
        </div>
      </>}
    </>
  );
}
