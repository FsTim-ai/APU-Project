"use client";
import Link from "next/link";
import { use, useCallback, useEffect, useRef, useState } from "react";
import PauseDialog from "@/components/hire/PauseDialog";
import ResultsTable from "@/components/hire/ResultsTable";
import StepRail from "@/components/StepRail";
import TopupModal from "@/components/hire/TopupModal";
import { api, approveMore, exportUrl, getTask, stopTask, streamTaskRun, ApiError,
  type Category, type Pause, type Task, type TaskEvent, type TaskResult } from "@/lib/api";
import { rm } from "@/lib/format";

const FINISHED = new Set(["COMPLETED", "STOPPED_PARTIAL"]);

/** Step 3: the hired task runs item by item; pauses for approval only if it would pass the held maximum. */
export default function RunPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [task, setTask] = useState<Task | null>(null);
  const [results, setResults] = useState<TaskResult[]>([]);
  const [running, setRunning] = useState<number | null>(null);
  const [usedTokens, setUsedTokens] = useState(0);
  const [chargedSoFar, setChargedSoFar] = useState(0);
  const [pause, setPause] = useState<Pause | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [needSen, setNeedSen] = useState<number | null>(null);
  const [disclaimer, setDisclaimer] = useState<string | null>(null);
  const [pauseHidden, setPauseHidden] = useState(false);
  const started = useRef(false);
  const abort = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    const t = await getTask(id);
    setTask(t); setResults(t.results); setUsedTokens(t.used_tokens); setPause(t.status === "PAUSED" ? t.pause : null);
    return t;
  }, [id]);

  const onEvent = useCallback((e: TaskEvent) => {
    if (e.type === "item_started") setRunning(e.index);
    else if (e.type === "item_done") {
      setResults((rs) => [...rs.filter((r) => r.index !== e.index), { index: e.index, status: "COMPLETED", output: e.output, tokens: e.tokens, error: null }]);
      setUsedTokens((u) => u + e.tokens); setChargedSoFar(e.charged_sen_so_far);
    } else if (e.type === "item_failed")
      setResults((rs) => [...rs.filter((r) => r.index !== e.index), { index: e.index, status: "FAILED", output: null, tokens: 0, error: e.error_code }]);
    else if (e.type === "paused") { setRunning(null); setPause(e); setPauseHidden(false); }
  }, []);

  const run = useCallback(async () => {
    abort.current?.abort(); const ac = new AbortController(); abort.current = ac;
    setErr(null);
    try { await streamTaskRun(id, onEvent, ac.signal); await refresh(); }
    catch (e) { if ((e as Error).name !== "AbortError") setErr(e instanceof ApiError ? e.message : "The run stopped unexpectedly. Reload to see where it got to."); }
    finally { setRunning(null); }
  }, [id, onEvent, refresh]);

  // A previous connection (reload, back link, dropped network) may still be winding down on the server; it hands the
  // task back as HELD when it notices, so wait for that and carry on from the next unfinished item.
  const resumeWhenFree = useCallback(async () => {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 750));
      const t = await refresh().catch(() => null);
      if (!t || t.status !== "RUNNING") { if (t?.status === "HELD") run(); return; }
    }
    setErr("This task is still busy on the server. Reload in a moment to continue.");
  }, [refresh, run]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    refresh().then((t) => {
      api<{ category: Category }>(`/v1/categories/${t.category_slug}/services`).then((d) => setDisclaimer(d.category.disclaimer)).catch(() => setDisclaimer(null));
      if (t.status === "HELD") run();
      else if (t.status === "RUNNING") resumeWhenFree();
    }).catch((e) => setErr(e instanceof ApiError ? e.message : "Could not load this task"));
  }, [refresh, run, resumeWhenFree]);
  useEffect(() => () => abort.current?.abort(), []);

  async function approve() {
    setBusy(true); setErr(null);
    try { await approveMore(id); setPause(null); await refresh(); run(); }
    catch (e) {
      if (e instanceof ApiError && e.status === 402) setNeedSen(Number(e.data.need_sen) || 0);
      else setErr(e instanceof ApiError ? e.message : "Could not approve");
    } finally { setBusy(false); }
  }

  async function stop() {
    setBusy(true); setErr(null);
    try { await stopTask(id); setPause(null); await refresh(); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Could not stop the task"); }
    finally { setBusy(false); }
  }

  if (err && !task) return <div className="card p-6 text-center"><p role="alert" className="text-danger">{err}</p><Link className="btn-primary mt-3" href="/hire">Back to the job form</Link></div>;
  if (!task) return <div className="card h-96 animate-pulse bg-slate-100" />;

  const n = task.items.length;
  const done = results.length;
  const finished = FINISHED.has(task.status);
  const budgetPct = task.approved_tokens ? Math.min(100, Math.round((usedTokens / task.approved_tokens) * 100)) : 0;
  const charged = finished ? task.charged_sen : chargedSoFar;
  const heading = task.status === "COMPLETED" ? "Task complete" : task.status === "STOPPED_PARTIAL" ? "Task stopped, finished items kept" : pause ? "Paused, waiting for you" : "Working on your task";

  return (
    <>
      <StepRail current={5} />
      <Link href="/hire/matches" className="mb-2 inline-flex min-h-11 items-center text-sm text-primary">‹ Back to matches</Link>
      <header className="mb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">Step 5 · Results</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{heading}</h1>
        <p className="mt-1 text-sm text-muted">{task.service_slug} · up to {task.display.approved} held</p>
      </header>

      <section className="card mb-4 grid gap-4 p-4 sm:grid-cols-3" aria-live="polite">
        <div><p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Progress</p>
          <p className="num text-2xl font-bold">Item {Math.min(done + (running != null ? 1 : 0), n)} / {n}</p></div>
        <div><p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Tokens used vs budget</p>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={budgetPct} aria-valuemin={0} aria-valuemax={100} aria-label="Token budget used">
            <div className={`h-full rounded-full ${budgetPct >= 90 ? "bg-warning" : "bg-primary"}`} style={{ width: `${budgetPct}%` }} /></div>
          <p className="num mt-1 text-xs text-muted">{usedTokens.toLocaleString()} / {task.approved_tokens.toLocaleString()} tokens</p></div>
        <div><p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{finished ? "Charged" : "RM so far"}</p>
          <p className="num text-2xl font-bold">{rm(charged)}</p>
          {finished && <p className="num text-sm text-tier-a">Refunded {task.display.refunded} to your wallet</p>}</div>
      </section>

      {finished && <p className="mb-4 rounded-xl bg-tier-a-bg p-3 text-sm text-tier-a">Charged <strong className="num">{task.display.charged}</strong> · Refunded <strong className="num">{task.display.refunded}</strong>. {task.status === "STOPPED_PARTIAL" ? `${done} of ${n} items finished and kept.` : ""}</p>}
      {pause && pauseHidden && <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-warning-bg p-3 text-sm text-warning">
        <span>Paused before item {pause.completed + 1}: about {rm(pause.more_min_sen)} – {rm(pause.more_max_sen)} more to finish.</span>
        <button type="button" className="btn-primary min-h-10" onClick={() => setPauseHidden(false)}>Decide</button></div>}
      {err && <p role="alert" className="mb-3 rounded-xl bg-danger-bg p-3 text-sm text-danger">{err}</p>}

      <ResultsTable items={task.items} results={results} category={task.category_slug} disclaimer={disclaimer} runningIndex={running} />

      {done > 0 && <div className="mt-4 flex flex-wrap gap-2">
        <a className="btn-ghost min-h-10" href={exportUrl(id, "csv")} download>Export CSV</a>
        <a className="btn-ghost min-h-10" href={exportUrl(id, "json")} download>Export JSON</a>
        {finished && <Link className="btn-primary min-h-10" href="/hire">Start another job →</Link>}
      </div>}

      <PauseDialog pause={pause} open={!pauseHidden} onClose={() => setPauseHidden(true)} chargedSoFar={rm(chargedSoFar || task.charged_sen)} busy={busy} onApprove={approve} onStop={stop} />
      {needSen != null && <TopupModal key={needSen} open serviceSlug={task.service_slug} needSen={needSen} onClose={() => setNeedSen(null)}
        onPaid={() => { setNeedSen(null); approve(); }} />}
    </>
  );
}
