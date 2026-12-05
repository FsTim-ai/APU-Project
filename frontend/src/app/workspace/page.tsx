"use client";
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import StepRail from "@/components/StepRail";
import ResultCard from "@/components/ResultCard";
import { SimBanner } from "@/components/Badges";
import { api, ApiError, type Service } from "@/lib/api";
import { ms, rm } from "@/lib/format";

type WS = { wallet: { available_balance_sen: number; held_balance_sen: number }; org: { name: string };
  subscriptions: { id: string; service_name: string; quota_total: number; quota_used: number; remaining: number }[];
  rented_services: Service[]; runs: { id: string; service_name: string; status: string; settlement_state: string; charged_sen: number; latency_ms: number; created_at: string }[] };

function Workspace() {
  const q = useSearchParams();
  const [ws, setWs] = useState<WS | null>(null);
  const [slug, setSlug] = useState(q.get("service") ?? "");
  const [text, setText] = useState("");
  const [fail, setFail] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [last, setLast] = useState<any>(null);

  const load = useCallback(() => api<WS>("/v1/workspace").then((w) => { setWs(w); setSlug((s) => s || w.rented_services[0]?.slug || ""); }).catch((e) => setMsg({ kind: "err", text: e.message })), []);
  useEffect(() => { load(); }, [load]);

  const svc = ws?.rented_services.find((s) => s.slug === slug);
  async function run() {
    setBusy(true); setMsg(null);
    try {
      const r = await api<any>("/v1/runs/execute", { method: "POST", body: JSON.stringify({ service_slug: slug, input_text: text, simulate_failure: fail || null }) });
      setWs(r.workspace); setLast(r);
      setMsg(r.message ? { kind: "err", text: r.message } : { kind: "ok", text: `Run complete — charged ${rm(r.run.charged_sen)}.` });
    } catch (e) { setMsg({ kind: "err", text: e instanceof ApiError ? e.message : "Run failed" }); } finally { setBusy(false); }
  }

  if (!ws) return msg ? <p role="alert" className="rounded-xl bg-danger-bg p-3 text-danger">{msg.text}</p> : <div className="card h-64 animate-pulse bg-slate-100" />;
  return (
    <>
      <StepRail current={7} />
      {q.get("paid") && <div className="mb-3"><SimBanner text="SIMULATED PAYMENT SUCCESSFUL — your rental workspace is unlocked" /></div>}
      <h1 className="mb-3 text-xl font-bold">My Workspace <span className="text-base font-normal text-muted">· {ws.org.name}</span></h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="card p-4"><div className="text-xs text-muted">Wallet balance</div><div className="num text-2xl font-bold">{rm(ws.wallet.available_balance_sen)}</div><div className="num text-xs text-muted">on hold: {rm(ws.wallet.held_balance_sen)}</div></div>
        {ws.subscriptions.map((s) => <div key={s.id} className="card p-4"><div className="text-xs text-muted">{s.service_name} — monthly plan</div><div className="num text-2xl font-bold">{s.remaining}<span className="text-sm font-normal text-muted"> / {s.quota_total} runs left</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-primary" style={{ width: `${(s.remaining / s.quota_total) * 100}%` }} /></div></div>)}
      </div>

      {ws.rented_services.length === 0 ? <div className="card mt-4 p-6 text-center"><p className="mb-3">You haven&apos;t rented an AI service yet.</p><Link href="/" className="btn-primary">Find an AI service</Link></div> : (
        <section className="card mt-4 p-4">
          <div className="grid gap-3 md:grid-cols-[1fr_2fr]">
            <div className="space-y-3"><label className="block text-sm font-medium">Rented service
              <select className="input mt-1" value={slug} onChange={(e) => setSlug(e.target.value)}>{ws.rented_services.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
              <label className="block text-sm font-medium">Demo: simulate failure<select className="input mt-1" value={fail} onChange={(e) => setFail(e.target.value)}><option value="">none</option><option value="timeout">Webhook timeout (&gt;20s)</option><option value="upstream">Upstream 5xx</option><option value="schema">Invalid schema output</option></select></label>
              {svc && <p className="text-xs text-muted">{rm(svc.price_per_run_sen)}/run · failed runs are never charged.</p>}</div>
            <div><label htmlFor="in" className="mb-1 block text-sm font-medium">Your data (max 2,000 chars)</label>
              <textarea id="in" className="input min-h-32" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste a customer chat or receipt text…" />
              <button className="btn-cta mt-2 w-full sm:w-auto" onClick={run} disabled={busy || !text.trim() || !slug}>{busy ? "Running…" : "Run with my data →"}</button></div>
          </div>
          {msg && <p role={msg.kind === "err" ? "alert" : "status"} className={`mt-3 rounded-xl p-3 text-sm font-medium ${msg.kind === "err" ? "bg-danger-bg text-danger" : "bg-tier-a-bg text-tier-a"}`}>{msg.text}</p>}
        </section>)}

      {last && svc && <div className="mt-4 max-w-2xl"><ResultCard service={svc} run={{ status: last.result.status, output: last.result.output, citations: last.result.citations, latency_ms: last.result.latency_ms, error: last.result.error, pii_redacted_count: last.result.pii_redacted_count }} differs={new Set()} category={svc.category} disclaimer={svc.category.includes("myinvois") ? "MyInvois-Ready Draft Fields — Verify Before Official LHDN Submission" : null} onRent={() => {}} /></div>}

      <h2 className="mb-2 mt-6 font-bold">Recent runs</h2>
      <div className="card overflow-x-auto"><table className="w-full min-w-[30rem] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-muted"><tr><th className="p-3">Service</th><th className="p-3">Status</th><th className="p-3">Billing</th><th className="p-3 text-right">Charged</th><th className="p-3 text-right">Time</th></tr></thead>
        <tbody>{ws.runs.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-muted">No runs yet.</td></tr>}
          {ws.runs.map((r) => <tr key={r.id} className="border-t border-border"><td className="p-3">{r.service_name}</td><td className="p-3"><span className={`pill ${r.status === "COMPLETED" ? "bg-tier-a-bg text-tier-a" : "bg-danger-bg text-danger"}`}>{r.status}</span></td><td className="p-3 text-xs">{r.settlement_state}</td><td className="num p-3 text-right">{rm(r.charged_sen)}</td><td className="num p-3 text-right">{ms(r.latency_ms)}</td></tr>)}</tbody></table></div>
    </>
  );
}
export default function Page() { return <Suspense fallback={<div className="card h-64 animate-pulse bg-slate-100" />}><Workspace /></Suspense>; }
