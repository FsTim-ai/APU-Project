"use client";
import { Fragment, useState } from "react";
import { Receipt, Replies } from "@/components/ResultCard";
import type { TaskResult } from "@/lib/api";

const REPLIES = "multilingual-customer-replies";

type Props = { items: string[]; results: TaskResult[]; category: string; disclaimer: string | null; runningIndex: number | null };

/** One summary row per item of the task; a row expands to the full structured output. */
function summary(category: string, r: TaskResult): string {
  const o = r.output;
  if (!o) return r.error ?? "—";
  if (category === REPLIES) return String(o.suggested_reply ?? "").slice(0, 80);
  return `${o.supplier_name ?? "?"} · ${o.original_currency ?? ""} ${((o.grand_total_minor ?? 0) / 100).toFixed(2)}`;
}

export default function ResultsTable({ items, results, category, disclaimer, runningIndex }: Props) {
  const [open, setOpen] = useState<number | null>(null);
  const byIndex = new Map(results.map((r) => [r.index, r]));
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] text-sm">
          <thead className="bg-slate-50 text-xs text-muted">
            <tr><th className="p-2 text-left">#</th><th className="p-2 text-left">Result</th><th className="p-2 text-left">Status</th><th className="p-2 text-right">Tokens</th></tr>
          </thead>
          <tbody>
            {items.map((_, i) => {
              const r = byIndex.get(i);
              const flagged = r?.output?.arithmetic_warning || r?.output?.requires_human_escalation;
              const status = r ? (r.status === "COMPLETED" ? (flagged ? "Check" : "Done") : "Failed") : runningIndex === i ? "Running…" : "Not run";
              const tone = !r ? "text-muted" : r.status !== "COMPLETED" ? "text-danger" : flagged ? "text-warning" : "text-tier-a";
              return (
                <Fragment key={i}>
                  <tr className="border-t border-border">
                    <td className="num p-2">{i + 1}</td>
                    <td className="p-2">
                      {r?.output ? <button type="button" className="min-h-9 text-left text-primary underline-offset-2 hover:underline" aria-expanded={open === i}
                        onClick={() => setOpen(open === i ? null : i)}>{summary(category, r)}</button> : <span className="text-muted">{r ? summary(category, r) : "—"}</span>}
                    </td>
                    <td className={`p-2 font-medium ${tone}`}>{status}</td>
                    <td className="num p-2 text-right">{r ? r.tokens.toLocaleString() : "—"}</td>
                  </tr>
                  {open === i && r?.output && <tr className="bg-slate-50/60"><td colSpan={4} className="p-3">
                    {category === REPLIES ? <Replies o={r.output} /> : <Receipt o={r.output} />}</td></tr>}
                </Fragment>);
            })}
          </tbody>
        </table>
      </div>
      {disclaimer && <p className="border-t border-border p-3 text-[11px] text-muted">* {disclaimer}</p>}
    </div>
  );
}
