"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import AgentCard from "@/components/AgentCard";
import Icon from "@/components/Icon";
import Sheet from "@/components/Sheet";
import { CATEGORIES, COLLECTIONS, INTEGRATIONS } from "@/data/agents";
import { DEFAULT_FILTERS, parseParams, searchAgents, toParams, type Filters } from "@/lib/agentSearch";

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <fieldset className="border-b border-border pb-4"><legend className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">{title}</legend>{children}</fieldset>;
}
function Radio({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm"><input type="radio" className="h-4 w-4 accent-blue-600" checked={checked} onChange={onChange} />{label}</label>;
}

function FilterPanel({ f, set }: { f: Filters; set: (p: Partial<Filters>) => void }) {
  return (
    <div className="space-y-4">
      <Group title="Category">
        <Radio checked={!f.category} onChange={() => set({ category: "" })} label="All categories" />
        {CATEGORIES.map((c) => <Radio key={c.id} checked={f.category === c.id} onChange={() => set({ category: c.id })} label={c.name} />)}
      </Group>
      <Group title="Price">
        {([["", "Free & paid"], ["free", "Free only"], ["paid", "Paid only"]] as const).map(([v, l]) => <Radio key={v} checked={f.price === v} onChange={() => set({ price: v })} label={l} />)}
        <label className="mt-2 block text-sm">Max price (RM / month)
          <select className="input mt-1" value={f.maxPrice} onChange={(e) => set({ maxPrice: Number(e.target.value) })}>{[[0, "Any"], [30, "Up to RM 30"], [50, "Up to RM 50"], [100, "Up to RM 100"], [150, "Up to RM 150"]].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
      </Group>
      <Group title="Rating">{([[0, "Any rating"], [4, "4.0 & up"], [4.5, "4.5 & up"]] as const).map(([v, l]) => <Radio key={v} checked={f.rating === v} onChange={() => set({ rating: v })} label={l} />)}</Group>
      <Group title="Integration">
        <select className="input" aria-label="Integration" value={f.integration} onChange={(e) => set({ integration: e.target.value })}><option value="">Any integration</option>{INTEGRATIONS.map((i) => <option key={i}>{i}</option>)}</select>
      </Group>
      <Group title="Collection">
        <select className="input" aria-label="Collection" value={f.collection} onChange={(e) => set({ collection: e.target.value })}><option value="">All agents</option>{COLLECTIONS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
      </Group>
    </div>
  );
}

function Explore() {
  const router = useRouter();
  const sp = useSearchParams();
  const f = useMemo(() => parseParams(new URLSearchParams(sp.toString())), [sp]);
  const [ready, setReady] = useState(false);
  const [sheet, setSheet] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { setReady(true); if (sp.get("focus")) input.current?.focus(); }, [sp]);

  const set = (p: Partial<Filters>) => { const qs = toParams({ ...f, ...p }); router.replace(qs ? `/agents?${qs}` : "/agents", { scroll: false }); };
  const results = useMemo(() => searchAgents(f), [f]);
  const active = (Object.keys(f) as (keyof Filters)[]).filter((k) => k !== "sort" && f[k] !== DEFAULT_FILTERS[k]).length;
  const chips: [string, () => void][] = [];
  if (f.category) chips.push([CATEGORIES.find((c) => c.id === f.category)?.name ?? f.category, () => set({ category: "" })]);
  if (f.price) chips.push([f.price === "free" ? "Free only" : "Paid only", () => set({ price: "" })]);
  if (f.maxPrice) chips.push([`≤ RM ${f.maxPrice}`, () => set({ maxPrice: 0 })]);
  if (f.rating) chips.push([`${f.rating}+ stars`, () => set({ rating: 0 })]);
  if (f.integration) chips.push([f.integration, () => set({ integration: "" })]);
  if (f.collection) chips.push([COLLECTIONS.find((c) => c.id === f.collection)?.label ?? f.collection, () => set({ collection: "" })]);

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Explore AI agents</h1>
      <p className="mt-1 text-sm text-muted">Compare specialised agents by capability, pricing and integrations.</p>
      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-4 flex gap-2">
        <div className="relative flex-1"><Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <label htmlFor="q" className="sr-only">Search agents</label>
          <input id="q" ref={input} className="input min-h-12 pl-10" placeholder="Find an AI agent for your next task..." value={f.q} onChange={(e) => set({ q: e.target.value })} /></div>
        <button type="button" onClick={() => setSheet(true)} className="btn-ghost min-h-12 lg:hidden"><Icon name="filter" size={18} />Filters{active > 0 && <span className="num rounded-full bg-primary px-1.5 text-xs text-white">{active}</span>}</button>
      </form>

      <div className="mt-6 grid gap-8 lg:grid-cols-[16rem_1fr]">
        <aside className="hidden lg:block" aria-label="Filters"><div className="card sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto p-4"><FilterPanel f={f} set={set} /></div></aside>
        <section aria-live="polite">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium"><span className="num">{results.length}</span> {results.length === 1 ? "agent" : "agents"}{f.q && <> for “{f.q}”</>}</p>
            {chips.map(([l, rm]) => <button key={l} onClick={rm} className="pill min-h-8 gap-1 bg-primary-soft text-primary hover:bg-blue-200">{l}<Icon name="x" size={12} /><span className="sr-only">remove filter</span></button>)}
            {active > 0 && <button onClick={() => router.replace("/agents", { scroll: false })} className="min-h-9 text-xs font-semibold text-muted underline">Clear all</button>}
            <label className="ml-auto flex items-center gap-2 text-sm"><span className="text-muted">Sort</span>
              <select className="input w-auto" value={f.sort} onChange={(e) => set({ sort: e.target.value as Filters["sort"] })}>
                <option value="popular">Most popular</option><option value="rating">Highest rated</option><option value="price">Price: low to high</option><option value="newest">Newest</option></select></label>
          </div>
          {!ready ? <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="card h-72 animate-pulse bg-slate-100" />)}</div>
            : results.length === 0 ? (
              <div className="card flex flex-col items-center px-6 py-14 text-center"><span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500"><Icon name="search" /></span>
                <h2 className="mt-4 text-lg font-bold">No agents match yet</h2><p className="mt-1 max-w-sm text-sm text-muted">Try fewer filters or a broader search, or describe your task and let Smart Match suggest something.</p>
                <div className="mt-5 flex flex-col gap-2 sm:flex-row"><button className="btn-primary" onClick={() => router.replace("/agents")}>Reset filters</button><Link href="/match" className="btn-ghost">Try Smart Match</Link></div></div>
            ) : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{results.map((a) => <AgentCard key={a.slug} agent={a} />)}</div>}
        </section>
      </div>
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Filters">
        <FilterPanel f={f} set={set} />
        <div className="sticky bottom-0 -mx-4 mt-4 flex gap-2 border-t border-border bg-white p-4"><button className="btn-ghost flex-1" onClick={() => router.replace("/agents")}>Reset</button><button className="btn-primary flex-1" onClick={() => setSheet(false)}>Show {results.length} agents</button></div>
      </Sheet>
    </>
  );
}

export default function Page() { return <Suspense fallback={<div className="card h-64 animate-pulse bg-slate-100" />}><Explore /></Suspense>; }
