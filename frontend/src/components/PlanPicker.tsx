"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import Sheet from "./Sheet";
import CheckoutModal from "./CheckoutModal";
import { SimBanner } from "./Badges";
import { useSaved } from "./AgentCard";
import { api, ApiError, type Service } from "@/lib/api";
import type { Agent, Plan } from "@/data/agents";

const money = (n: number) => (n < 1 ? `RM ${n.toFixed(2)}` : `RM ${n.toLocaleString("en-MY", { minimumFractionDigits: n % 1 ? 2 : 0 })}`);
const unit = (p: Plan) => (p.period === "month" ? "/month" : p.period === "run" ? "/run" : p.period === "once" ? " one-time" : "");

function priceFor(p: Plan, annual: boolean) {
  if (p.priceRm == null) return 0;
  return annual && p.period === "month" ? Math.round(p.priceRm * 10) : p.priceRm; // annual = 2 months free
}

export function termsFor(p: Plan, annual: boolean): string[] {
  const t: string[] = [];
  if (p.priceRm === 0) return ["Free plan — no payment details needed.", `Usage limit: ${p.limit}.`, "You can delete your account at any time."];
  if (p.trialDays) t.push(`${p.trialDays}-day free trial where available; cancel before it ends to avoid being charged.`);
  if (p.period === "month") t.push(annual ? `Renews yearly at ${money(priceFor(p, true))} until cancelled.` : `Renews monthly at ${money(p.priceRm!)} until cancelled.`);
  if (p.period === "run") t.push("Pay only for successful runs. Failed or timed-out runs are not charged.");
  if (p.period === "once") t.push("One-time purchase. Updates included for the period shown.");
  t.push(`Usage limit: ${p.limit}.`, p.period === "month" ? "Cancel any time; access continues until the end of the paid period." : "No subscription to cancel.");
  return t;
}

function SimSheet({ agent, plan, annual, onClose }: { agent: Agent; plan: Plan; annual: boolean; onClose: () => void }) {
  const [ack, setAck] = useState(false);
  const [done, setDone] = useState(false);
  const free = plan.priceRm === 0;
  function confirm() {
    try {
      const list = JSON.parse(localStorage.getItem("kedai-my-agents") || "[]");
      list.push({ slug: agent.slug, planId: plan.id, billing: annual ? "annual" : "monthly", startedAt: new Date().toISOString(), simulated: true });
      localStorage.setItem("kedai-my-agents", JSON.stringify(list));
    } catch {}
    setDone(true);
  }
  return (
    <Sheet open onClose={onClose} title={done ? "Simulation complete" : `Get ${agent.name}`} modal>
      {done ? (
        <div className="space-y-4 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-tier-a-bg text-tier-a"><Icon name="check" size={28} /></span>
          <p className="font-semibold">Saved to “My Agents” in this browser.</p>
          <p className="rounded-xl bg-warning-bg p-3 text-sm text-warning">This is a prototype. Nothing was charged and no agent was deployed or connected to your tools.</p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center"><button className="btn-ghost" onClick={onClose}>Close</button><Link className="btn-primary" href="/agents">Keep exploring</Link></div>
        </div>
      ) : (
        <div className="space-y-4">
          <SimBanner text="SIMULATION — NO REAL MONEY CHARGED, NOTHING IS DEPLOYED" />
          <div className="rounded-xl border border-border p-3"><p className="text-sm font-semibold">{agent.name} · {plan.name}</p>
            <p className="num mt-1 text-2xl font-bold">{free ? "Free" : money(priceFor(plan, annual))}<span className="text-sm font-normal text-muted">{unit(plan)}{annual && plan.period === "month" ? " → billed yearly" : ""}</span></p></div>
          <ul className="space-y-1.5 text-sm">{termsFor(plan, annual).map((t) => <li key={t} className="flex gap-2"><Icon name="info" size={15} className="mt-0.5 shrink-0 text-primary" />{t}</li>)}</ul>
          <label className="flex min-h-11 cursor-pointer items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 accent-blue-600" checked={ack} onChange={(e) => setAck(e.target.checked)} />I understand this is a simulation: no payment is taken and the agent is not actually deployed.</label>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button className="btn-ghost" onClick={onClose}>Cancel</button><button className="btn-cta" disabled={!ack} onClick={confirm}>{free ? "Add free agent (simulated)" : "Simulate subscription"}</button></div>
        </div>
      )}
    </Sheet>
  );
}

export default function PlanPicker({ agent, liveService, liveError }: { agent: Agent; liveService: Service | null; liveError: string | null }) {
  const hasMonthly = agent.plans.some((p) => p.period === "month" && p.priceRm);
  const [annual, setAnnual] = useState(false);
  const [sel, setSel] = useState(() => (agent.plans.find((p) => p.highlight) ?? agent.plans[0]).id);
  const [sheet, setSheet] = useState(false);
  const [rent, setRent] = useState<Service | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const { saved, toggle } = useSaved(agent.slug);
  useEffect(() => { setSel((agent.plans.find((p) => p.highlight) ?? agent.plans[0]).id); setAnnual(false); }, [agent.slug, agent.plans]);
  const plan = agent.plans.find((p) => p.id === sel) ?? agent.plans[0];

  function get() {
    setErr(null);
    if (agent.live) {
      if (liveService) setRent(liveService);
      else setErr(liveError ?? "Loading live pricing from the kedAI API… try again in a moment.");
    } else setSheet(true);
  }

  return (
    <aside id="plans" className="card scroll-mt-24 p-5 lg:sticky lg:top-24" aria-label="Pricing plans">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Choose a plan</h2>
        {hasMonthly && (
          <div role="group" aria-label="Billing period" className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
            {[["Monthly", false], ["Annual", true]].map(([l, v]) => <button key={String(l)} aria-pressed={annual === v} onClick={() => setAnnual(v as boolean)} className={`min-h-9 rounded-md px-3 ${annual === v ? "bg-white shadow-sm" : "text-slate-500"}`}>{l as string}</button>)}
          </div>)}
      </div>
      {hasMonthly && annual && <p className="mt-1 text-xs font-medium text-tier-a">Annual billing: 2 months free</p>}
      <div role="radiogroup" aria-label="Plans" className="mt-3 space-y-2">
        {agent.plans.map((p) => {
          const on = p.id === sel;
          return (
            <label key={p.id} className={`block cursor-pointer rounded-xl border p-3 transition-colors ${on ? "border-primary bg-blue-50/60 ring-1 ring-primary" : "border-border hover:border-slate-300"}`}>
              <div className="flex items-start gap-3">
                <input type="radio" name="plan" className="mt-1 h-4 w-4 accent-blue-600" checked={on} onChange={() => setSel(p.id)} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2"><span className="font-semibold">{p.name}{p.highlight && <span className="pill ml-2 bg-primary text-white">Popular</span>}</span>
                    <span className="num font-bold">{p.priceRm === 0 ? "Free" : money(priceFor(p, annual))}<span className="text-xs font-normal text-muted">{unit(p)}{annual && p.period === "month" ? "" : ""}</span></span></div>
                  <p className="text-xs text-muted">{p.blurb}</p>
                  {on && <ul className="mt-2 space-y-1 text-xs">{p.features.map((f) => <li key={f} className="flex gap-1.5"><Icon name="check" size={13} className="mt-0.5 shrink-0 text-tier-a" />{f}</li>)}</ul>}
                </div>
              </div>
            </label>);
        })}
      </div>
      <ul className="mt-4 space-y-1.5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{termsFor(plan, annual).map((t) => <li key={t} className="flex gap-2"><Icon name="clock" size={13} className="mt-0.5 shrink-0" />{t}</li>)}</ul>
      {err && <p role="alert" className="mt-3 rounded-lg bg-danger-bg p-2 text-sm text-danger">{err}</p>}
      <div className="mt-4 grid gap-2">
        <button className="btn-cta min-h-12 text-base" onClick={get}>{plan.priceRm === 0 ? "Get Free Agent" : "Get This Agent"}</button>
        <div className="grid grid-cols-2 gap-2">
          <a href="#demo" className="btn-ghost">Try Demo</a>
          <button className="btn-ghost" onClick={toggle} aria-pressed={saved}><Icon name="heart" size={16} className={saved ? "fill-rose-500 text-rose-500" : ""} />{saved ? "Saved" : "Save"}</button>
        </div>
      </div>
      <p className="mt-3 text-center text-[11px] text-muted">{agent.live ? "Checkout is simulated — no real money is charged." : "Prototype listing: checkout is simulated and nothing is deployed."}</p>
      {sheet && <SimSheet agent={agent} plan={plan} annual={annual} onClose={() => setSheet(false)} />}
      <CheckoutModal service={rent} onClose={() => setRent(null)} />
    </aside>
  );
}

/** Loads live scorecard data for the six benchmark-verified agents. */
export function useLiveService(agent: Agent) {
  const [service, setService] = useState<Service | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!agent.live);
  useEffect(() => {
    if (!agent.live) { setService(null); setError(null); setLoading(false); return; }
    let off = false; setLoading(true); setError(null);
    api<{ services: Service[] }>(`/v1/categories/${agent.live.categorySlug}/services`)
      .then((d) => { if (!off) setService(d.services.find((s) => s.slug === agent.live!.serviceSlug) ?? null); })
      .catch((e) => { if (!off) setError(e instanceof ApiError ? e.message : "Could not load live data"); })
      .finally(() => { if (!off) setLoading(false); });
    return () => { off = true; };
  }, [agent]);
  return { service, error, loading };
}
