"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import JobForm from "@/components/hire/JobForm";
import { api, type Category } from "@/lib/api";

const RECEIPTS = "myinvois-receipt-extraction";
const QUICK = [
  { slug: RECEIPTS, label: "Extract receipts for MyInvois" },
  { slug: "multilingual-customer-replies", label: "Reply to customer messages" },
];

/** Landing hero. "Start a job" opens the job form right here, so the SME never has to go through the catalogue. */
export default function HireLanding() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState(RECEIPTS);
  const [cats, setCats] = useState<Category[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open || cats) return;
    api<Category[]>("/v1/categories").then(setCats).catch((e) => setErr(e instanceof Error ? e.message : "Could not load job types"));
  }, [open, cats]);

  useEffect(() => {
    if (!open) return;
    const el = panel.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  }, [open, category]);

  function start(slug: string) { setCategory(slug); setOpen(true); }

  return (
    <>
      <section className="hero-glow relative overflow-hidden rounded-3xl text-white" aria-labelledby="hero-title">
        <div className="grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative px-5 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-20">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-blue-100">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />Tested on Malaysian data before you hire
          </p>
          <h1 id="hero-title" className="mt-5 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Give us the job. <span className="text-gradient">See who does it best, and the price.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Paste your receipts or customer messages. We rank AI freelancers tested on data like yours, show a min – max price for this exact job,
            and you only pay for what the task actually uses.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <button type="button" onClick={() => start(category)} aria-expanded={open} aria-controls="job-form-panel"
              className="btn min-h-12 bg-accent px-6 text-base text-cream-50 hover:bg-accent-hover">Start a job <Icon name="arrow" size={18} /></button>
            <Link href="/match" className="btn min-h-12 border border-white/25 bg-white/5 px-6 text-base text-white hover:bg-white/10">
              <Icon name="sparkles" size={18} />Describe it in BM / 中文 / Manglish</Link>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Or jump straight to:</span>
            {QUICK.map((q) => (
              <button key={q.slug} type="button" onClick={() => start(q.slug)}
                className="min-h-9 rounded-full border border-white/15 bg-white/5 px-3 font-medium text-blue-100 hover:bg-white/10">{q.label}</button>))}
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 text-sm">
            {[["Min – max", "price before you hire"], ["1 in 50", "tasks pause to ask first"], ["RM 0", "for failed items"]].map(([v, l]) => (
              <div key={l}><dd className="num text-2xl font-bold">{v}</dd><dt className="text-xs text-slate-400">{l}</dt></div>))}
          </dl>
        </div>
      </section>

      {open && (
        <section id="job-form-panel" ref={panel} tabIndex={-1} className="scroll-mt-20 outline-none" aria-labelledby="job-form-title">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-accent">Step 1 · Job form</p>
              <h2 id="job-form-title" className="mt-1 text-2xl font-bold sm:text-3xl">What do you need done?</h2>
            </div>
            <button type="button" className="btn-ghost min-h-10" onClick={() => setOpen(false)}>Close</button>
          </div>
          {err && <p role="alert" className="rounded-xl bg-danger-bg p-3 text-sm text-danger">{err}</p>}
          {!cats && !err && <div className="card h-96 animate-pulse bg-slate-100" />}
          {cats && <JobForm key={category} categories={cats} initialCategory={category} />}
        </section>
      )}
    </>
  );
}
