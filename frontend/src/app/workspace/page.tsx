"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import StepRail from "@/components/StepRail";
import { api, type TaskStatus } from "@/lib/api";
import { rm } from "@/lib/format";

type TaskRow = { task_id: string; service_name: string; category_slug: string; status: TaskStatus; n_items: number; done_items: number;
  approved_sen: number; charged_sen: number; refunded_sen: number; created_at: string };
type WS = { wallet: { available_balance_sen: number; held_balance_sen: number }; org: { name: string }; tasks: TaskRow[] };

const STATUS: Record<TaskStatus, { label: string; tone: string }> = {
  HELD: { label: "Ready to run", tone: "bg-slate-100 text-muted" },
  RUNNING: { label: "Running", tone: "bg-primary-soft text-primary" },
  PAUSED: { label: "Needs your approval", tone: "bg-warning-bg text-warning" },
  COMPLETED: { label: "Complete", tone: "bg-tier-a-bg text-tier-a" },
  STOPPED_PARTIAL: { label: "Stopped, partial", tone: "bg-slate-100 text-foreground" },
};

/** The SME's wallet and every task they have hired, newest first. Each row opens its run page. */
export default function Workspace() {
  const [ws, setWs] = useState<WS | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<WS>("/v1/workspace").then(setWs).catch((e) => setErr(e.message)); }, []);

  if (err) return <p role="alert" className="rounded-xl bg-danger-bg p-3 text-danger">{err}</p>;
  if (!ws) return <div className="card h-64 animate-pulse bg-slate-100" />;
  return (
    <>
      <StepRail current={5} />
      <h1 className="mb-3 text-xl font-bold">My tasks <span className="text-base font-normal text-muted">· {ws.org.name}</span></h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="card p-4"><div className="text-xs text-muted">Wallet balance</div><div className="num text-2xl font-bold">{rm(ws.wallet.available_balance_sen)}</div>
          <div className="num text-xs text-muted">held for running tasks: {rm(ws.wallet.held_balance_sen)}</div></div>
        <Link href="/hire" className="card flex flex-col justify-center p-4 transition-shadow hover:shadow-md">
          <span className="font-semibold text-primary">Start a new job →</span><span className="text-xs text-muted">Fill the job form, compare matches and prices, then hire.</span></Link>
      </div>

      <h2 className="mb-2 mt-6 font-bold">Tasks</h2>
      {ws.tasks.length === 0 ? <div className="card p-6 text-center"><p className="mb-3">You haven&apos;t hired an AI freelancer for a task yet.</p><Link href="/hire" className="btn-primary">Open the job form</Link></div> : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-muted"><tr><th className="p-3">Freelancer</th><th className="p-3">Status</th><th className="p-3 text-right">Items</th><th className="p-3 text-right">Charged</th><th className="p-3 text-right">Refunded</th></tr></thead>
            <tbody>{ws.tasks.map((t) => (
              <tr key={t.task_id} className="border-t border-border">
                <td className="p-3"><Link href={`/hire/run/${t.task_id}`} className="font-medium text-primary hover:underline">{t.service_name}</Link>
                  <div className="num text-xs text-muted">{new Date(t.created_at).toLocaleString("en-MY")}</div></td>
                <td className="p-3"><span className={`pill ${STATUS[t.status].tone}`}>{STATUS[t.status].label}</span></td>
                <td className="num p-3 text-right">{t.done_items} / {t.n_items}</td>
                <td className="num p-3 text-right">{rm(t.charged_sen)}</td>
                <td className="num p-3 text-right">{rm(t.refunded_sen)}</td>
              </tr>))}</tbody>
          </table>
        </div>)}
    </>
  );
}
