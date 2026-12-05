"use client";
import { useState } from "react";
import { PrivacyBadge, TierBadge } from "./Badges";
import { ms, rm } from "@/lib/format";
import type { Service } from "@/lib/api";

const CUR: Record<string, string> = { MYR: "RM ", SGD: "S$", CNY: "¥", USD: "US$" };
const money = (n: number, c: string) => `${CUR[c] ?? ""}${(n / 100).toLocaleString("en-MY", { minimumFractionDigits: 2 })}`;
const STAGE: Record<string, string> = { queued: "Queued", redacting_pii: "Masking MyKad / phone numbers", ocr_parsing: "Reading document", retrieving_sources: "Retrieving cited sources",
  calling_webhook: "Calling seller webhook (signed)", generating: "Generating", validating_schema: "Validating schema" };

export type RunState = { stage?: string; elapsed?: number; status?: string; output?: any; citations?: any[]; latency_ms?: number; error?: string | null; pii_redacted_count?: number };

function Citations({ list }: { list: { chunk_id: string; excerpt: string }[] }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!list.length) return <span className="pill bg-danger-bg text-danger">⚠ No Verified Sources Cited</span>;
  return <div><div className="flex flex-wrap gap-1.5">{list.map((c) => <button key={c.chunk_id} onClick={() => setOpen(open === c.chunk_id ? null : c.chunk_id)} aria-expanded={open === c.chunk_id}
      className="pill min-h-8 bg-tier-a-bg text-tier-a">{c.chunk_id}</button>)}</div>
    {open && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-xs text-muted">{list.find((c) => c.chunk_id === open)?.excerpt}</p>}</div>;
}

export function Replies({ o }: { o: any }) {
  const it = o.extracted_items?.[0];
  return <div className="space-y-3">
    <div className="rounded-2xl rounded-tl-sm bg-emerald-50 p-3 text-sm">{o.suggested_reply}</div>
    <dl className="grid grid-cols-2 gap-2 text-sm"><div><dt className="text-xs text-muted">Intent</dt><dd className="font-semibold">{o.intent}</dd></div><div><dt className="text-xs text-muted">Destination</dt><dd className="font-semibold">{o.destination_country}</dd></div>
      <div><dt className="text-xs text-muted">Languages</dt><dd>{o.detected_customer_languages.join(" + ")}</dd></div><div><dt className="text-xs text-muted">Human review</dt><dd>{o.requires_human_escalation ? "Yes" : "No"}</dd></div></dl>
    {it && <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full text-sm"><thead className="bg-slate-50 text-xs text-muted"><tr><th className="p-2 text-left">Item</th><th className="p-2 text-right">Qty</th><th className="p-2 text-left">Note</th></tr></thead>
      <tbody><tr className="border-t border-border"><td className="p-2">{it.item_name}</td><td className="num p-2 text-right font-bold">{it.quantity}</td><td className="p-2 text-xs text-warning">{it.modification_note ?? "—"}</td></tr></tbody></table></div>}
  </div>;
}

export function Receipt({ o }: { o: any }) {
  const c = o.original_currency;
  return <div className="space-y-3">
    <dl className="grid grid-cols-2 gap-2 text-sm"><div className="col-span-2"><dt className="text-xs text-muted">Supplier</dt><dd className="font-semibold">{o.supplier_name}</dd></div>
      <div><dt className="text-xs text-muted">SSM</dt><dd className="num">{o.supplier_ssm_or_reg ?? "—"}</dd></div><div><dt className="text-xs text-muted">Invoice no.</dt><dd className="num break-all">{o.invoice_number ?? "—"}</dd></div>
      <div><dt className="text-xs text-muted">Date</dt><dd className="num whitespace-nowrap">{o.invoice_date_iso ?? "—"}</dd></div>
      <div><dt className="text-xs text-muted">Currency</dt><dd className="font-semibold">{c}{o.cross_border_conversion_required && <span className="ml-1 text-xs text-warning">convert to MYR</span>}</dd></div></dl>
    <div className="overflow-x-auto rounded-xl border border-border"><table className="w-full min-w-[20rem] text-sm"><thead className="bg-slate-50 text-xs text-muted"><tr><th className="p-2 text-left">Item</th><th className="p-2">LHDN</th><th className="p-2 text-right">Amount</th></tr></thead>
      <tbody>{o.line_items.map((l: any, i: number) => <tr key={i} className="border-t border-border"><td className="p-2">{l.description}<div className="num text-xs text-muted">{l.quantity} × {money(l.unit_price_minor, c)} · {l.tax_type}</div></td>
        <td className="num p-2 text-center font-semibold">{l.suggested_lhdn_classification_code}</td><td className="num p-2 text-right">{money(l.line_total_minor, c)}</td></tr>)}</tbody></table></div>
    <dl className="num space-y-1 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(o.subtotal_minor, c)}</dd></div><div className="flex justify-between"><dt>Tax</dt><dd>{money(o.tax_total_minor, c)}</dd></div>
      <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{money(o.grand_total_minor, c)}</dd></div></dl>
    {o.arithmetic_warning && <p className="rounded-lg bg-warning-bg p-2 text-xs text-warning">⚠ Arithmetic mismatch — needs human review.</p>}
  </div>;
}

export default function ResultCard({ service, run, differs, category, disclaimer, onRent }: { service: Service; run?: RunState; differs: Set<string>; category: string; disclaimer: string | null; onRent: () => void }) {
  const [raw, setRaw] = useState(false);
  const v = service.verified_version!;
  const done = run?.status && run.status !== "RUNNING";
  const ok = run?.status === "COMPLETED";
  return (
    <article className="card flex flex-col overflow-hidden" aria-busy={!done}>
      <header className="border-b border-border bg-slate-50 p-3">
        <div className="flex items-start justify-between gap-2"><h3 className="font-bold leading-tight">{service.name}</h3><TierBadge tier={v.tier} score={v.scorecard?.composite_score} /></div>
        <div className="mt-1 flex flex-wrap items-center gap-2"><PrivacyBadge v={v} /><span className="text-xs text-muted">{service.execution_mode === "HOSTED" ? "Platform-hosted" : "External webhook"}</span>
          {run?.latency_ms != null && done && <span className="num ml-auto text-xs font-semibold">{ms(run.latency_ms)}</span>}</div>
      </header>
      <div className="flex-1 p-3">
        {!done && <div role="status" className="space-y-2 py-4 text-sm"><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-1/3 animate-pulse rounded-full bg-primary" /></div>
          <p className="text-muted">{run?.stage ? STAGE[run.stage] ?? run.stage : "Waiting…"}{run?.elapsed != null && <span className="num"> · {(run.elapsed / 1000).toFixed(1)}s</span>}</p></div>}
        {done && !ok && <div role="alert" className="rounded-xl bg-danger-bg p-3 text-sm text-danger"><strong>Service failed</strong> ({run?.status})<p className="mt-1">{run?.error}</p><p className="mt-1 font-semibold">RM 0.00 charged (Auto-Protected by kedAI)</p></div>}
        {ok && <div className="space-y-3">
          {(run?.pii_redacted_count ?? 0) > 0 && <p className="rounded-lg bg-warning-bg px-2 py-1 text-xs font-medium text-warning">🛡 PII Shield masked {run!.pii_redacted_count} item(s) before dispatch</p>}
          {differs.size > 0 && <p className="text-xs text-warning">Differs from other services on: {[...differs].join(", ")}</p>}
          {raw ? <pre className="num max-h-80 overflow-auto rounded-xl bg-slate-900 p-3 text-xs text-slate-100">{JSON.stringify(run!.output, null, 2)}</pre>
            : category === "multilingual-customer-replies" ? <Replies o={run!.output} /> : <Receipt o={run!.output} />}
          <Citations list={run!.citations ?? []} />
          {disclaimer && <p className="text-[11px] text-muted">* {disclaimer}</p>}
          <button className="min-h-9 text-xs font-medium text-primary" onClick={() => setRaw((r) => !r)}>{raw ? "Show formatted" : "Show raw JSON"}</button>
        </div>}
      </div>
      <footer className="border-t border-border p-3"><button className="btn-cta w-full" onClick={onRent} disabled={!ok}>Rent This AI — <span className="num">{rm(service.price_per_run_sen)}/run{service.monthly_plan_price_sen ? ` | ${rm(service.monthly_plan_price_sen, 0)}/mo` : ""}</span></button></footer>
    </article>
  );
}
