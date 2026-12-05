"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import type { Agent } from "@/data/agents";

/** Interactive preview. Output is a pre-written sample — it never calls a real model. */
export default function AgentDemo({ agent }: { agent: Agent }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const ex = agent.examples[i];

  const stop = () => { if (timer.current) clearInterval(timer.current); timer.current = null; };
  useEffect(() => () => stop(), []);
  useEffect(() => { stop(); setShown(null); setRunning(false); }, [i, agent.slug]);

  function run() {
    stop(); setRunning(true); setShown("");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setShown(ex.output); setRunning(false); return; }
    let n = 0;
    setTimeout(() => {
      timer.current = setInterval(() => {
        n += 3; setShown(ex.output.slice(0, n));
        if (n >= ex.output.length) { stop(); setShown(ex.output); setRunning(false); }
      }, 18);
    }, 500);
  }

  return (
    <section id="demo" className="card scroll-mt-24 overflow-hidden" aria-labelledby="demo-title">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-slate-50 px-4 py-3">
        <h2 id="demo-title" className="flex items-center gap-2 font-bold"><Icon name="play" size={16} className="text-primary" />Try a sample task</h2>
        <span className="pill bg-warning-bg text-warning">Simulated sample output — no AI is called</span>
      </div>
      <div className="space-y-4 p-4">
        {agent.examples.length > 1 && (
          <div role="tablist" className="flex gap-2">{agent.examples.map((_, k) => <button key={k} role="tab" aria-selected={i === k} onClick={() => setI(k)} className={`min-h-9 rounded-lg px-3 text-xs font-semibold ${i === k ? "bg-primary text-white" : "border border-border"}`}>Example {k + 1}</button>)}</div>)}
        <div>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Your request</p>
          <p className="rounded-xl border border-border bg-white p-3 text-sm">{ex.prompt}</p>
        </div>
        <button className="btn-primary" onClick={run} disabled={running}>{running ? "Working…" : shown ? "Run again" : "Run sample"} <Icon name="play" size={14} /></button>
        <div aria-live="polite">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{agent.name} responds</p>
          <div className="min-h-20 rounded-xl bg-ink p-4 text-sm leading-relaxed text-slate-100">
            {shown == null ? <span className="text-slate-500">Press “Run sample” to preview the kind of output you can expect.</span> : <>{shown}{running && <span className="caret ml-0.5 inline-block h-4 w-0.5 bg-slate-300 align-middle" />}</>}
          </div>
        </div>
        {agent.live && <p className="text-sm text-muted">Want real results? <Link className="font-semibold text-primary underline" href={`/tasks/${agent.live.categorySlug}`}>Compare this agent live on Malaysian sample data</Link> — free, no card needed.</p>}
      </div>
    </section>
  );
}
