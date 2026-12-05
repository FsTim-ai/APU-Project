"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Icon, { type IconName } from "@/components/Icon";
import AgentCard, { AgentAvatar } from "@/components/AgentCard";
import { AGENTS, AGENT_BY_SLUG, CATEGORIES, COLLECTIONS, SUGGESTED_SEARCHES, type Collection } from "@/data/agents";

/* ------------------------------------------------------------------ Hero */
const FLOATERS = [
  { slug: "finpilot-ai", task: "Cash-flow report ready", cls: "float-a left-0 top-2" },
  { slug: "pasarchat-pro", task: "Replied in BM · order updated", cls: "float-b right-0 top-24" },
  { slug: "devmate-ai", task: "3 potential bugs found", cls: "float-c left-8 bottom-2" },
];

export function Hero() {
  return (
    <section className="hero-glow relative overflow-hidden rounded-3xl text-white" aria-labelledby="hero-title">
      <div className="grid-fade pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative grid items-center gap-10 px-5 py-12 pb-16 sm:px-10 sm:py-16 sm:pb-20 lg:grid-cols-[1.15fr_1fr] lg:px-14 lg:py-20 lg:pb-24">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-blue-100">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />Tested on Malaysian data before you hire
          </p>
          <h1 id="hero-title" className="mt-5 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Meet Your Next <span className="text-gradient">AI Teammate.</span>
          </h1>
          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
            Discover specialized AI agents built to handle real tasks, automate workflows, and help you get more done.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/hire" className="btn min-h-12 bg-accent px-6 text-base text-cream-50 hover:bg-accent-hover">Hire an AI for a job <Icon name="arrow" size={18} /></Link>
            <Link href="/agents" className="btn min-h-12 border border-white/25 bg-white/5 px-6 text-base text-white hover:bg-white/10">Explore AI Agents</Link>
            <Link href="/developer" className="btn min-h-12 border border-white/25 bg-white/5 px-6 text-base text-white hover:bg-white/10">Build Your Own Agent</Link>
          </div>
          <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 text-sm">
            {[[`${AGENTS.length}`, "AI agents"], [`${CATEGORIES.length}`, "categories"], ["RM 0", "charged on failed runs"]].map(([v, l]) => (
              <div key={l}><dd className="num text-2xl font-bold">{v}</dd><dt className="text-xs text-slate-400">{l}</dt></div>))}
          </dl>
        </div>
        {/* decorative agents-at-work showcase */}
        <div className="relative mx-auto hidden h-80 w-full max-w-md sm:block" aria-hidden="true">
          <div className="absolute inset-6 rounded-3xl border border-white/10 bg-white/[0.04] backdrop-blur-sm" />
          {FLOATERS.map((f) => { const a = AGENT_BY_SLUG[f.slug]; return (
            <div key={f.slug} className={`absolute ${f.cls} flex w-64 items-center gap-3 rounded-2xl border border-white/10 bg-ink-2/90 p-3 shadow-2xl backdrop-blur`}>
              <AgentAvatar agent={a} size={40} />
              <div className="min-w-0"><p className="truncate text-sm font-semibold">{a.name}</p><p className="flex items-center gap-1.5 truncate text-xs text-slate-400"><Icon name="check" size={12} className="text-emerald-400" />{f.task}</p></div>
            </div>); })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ Search & discovery */
const QUICK = [
  { label: "Free", q: "price=free" }, { label: "Under RM 50", q: "maxPrice=50" }, { label: "Top rated", q: "sort=rating" },
  { label: "Most popular", q: "sort=popular" }, { label: "Works with WhatsApp", q: "integration=WhatsApp+Business" },
];

export function SearchPanel() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const go = (query: string) => router.push(`/agents?q=${encodeURIComponent(query)}`);
  return (
    <section className="-mt-9 px-2 sm:px-8" aria-label="Search AI agents">
      <form role="search" onSubmit={(e) => { e.preventDefault(); go(q); }} className="card relative z-10 p-3 shadow-xl sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row">
          <label htmlFor="home-search" className="sr-only">Search AI agents</label>
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input id="home-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find an AI agent for your next task..." className="input min-h-12 pl-10" />
          </div>
          <button className="btn-cta min-h-12 px-6" type="submit">Search agents</button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted">Try:</span>
          {SUGGESTED_SEARCHES.map((s) => <button type="button" key={s} onClick={() => go(s)} className="min-h-9 rounded-full border border-border bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:border-primary hover:text-primary">{s}</button>)}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          <span className="flex items-center gap-1 text-xs font-medium text-muted"><Icon name="filter" size={14} />Quick filters:</span>
          {QUICK.map((f) => <Link key={f.label} href={`/agents?${f.q}`} className="inline-flex min-h-9 items-center rounded-full bg-primary-soft px-3 text-xs font-semibold text-primary hover:bg-blue-200">{f.label}</Link>)}
          <Link href="/match" className="ml-auto inline-flex min-h-9 items-center gap-1 text-xs font-semibold text-violet hover:underline"><Icon name="sparkles" size={14} />Describe it in BM / 中文 / Manglish</Link>
        </div>
      </form>
    </section>
  );
}

/* ------------------------------------------------------------------ Shared heading */
export function SectionHead({ id, eyebrow, title, action }: { id?: string; eyebrow: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div><p className="text-xs font-bold uppercase tracking-widest text-primary">{eyebrow}</p><h2 id={id} className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2></div>
      {action}
    </div>
  );
}

/* ------------------------------------------------------------------ Categories */
export function CategoryGrid() {
  return (
    <section id="categories" className="scroll-mt-24" aria-labelledby="cat-title">
      <SectionHead id="cat-title" eyebrow="Categories" title="Find an agent for every part of your business" />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORIES.map((c) => {
          const n = AGENTS.filter((a) => a.category === c.id).length;
          return (
            <li key={c.id}>
              <Link href={`/agents?category=${c.id}`} className="card card-hover group flex h-full flex-col p-5">
                <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${c.tone} text-white`}><Icon name={c.icon} size={22} /></span>
                <h3 className="mt-4 font-bold group-hover:text-primary">{c.name}</h3>
                <p className="mt-1 flex-1 text-sm text-muted">{c.description}</p>
                <p className="num mt-3 flex items-center justify-between text-xs font-semibold text-slate-600">{n} {n === 1 ? "agent" : "agents"}<Icon name="arrow" size={16} className="text-slate-400 transition-transform group-hover:translate-x-1" /></p>
              </Link>
            </li>);
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ Featured */
const FEATURED = ["finpilot-ai", "supportflow-ai", "devmate-ai", "pasarchat-pro", "myinvois-vision-rag", "insightiq-ai"];
export function Featured() {
  return (
    <section aria-labelledby="feat-title">
      <SectionHead id="feat-title" eyebrow="Featured" title="Agents teams are using right now" action={<Link href="/agents" className="btn-ghost">View all agents <Icon name="arrow" size={16} /></Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{FEATURED.map((s) => <AgentCard key={s} agent={AGENT_BY_SLUG[s]} />)}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ How it works */
const STEPS: { icon: IconName; title: string; text: string }[] = [
  { icon: "search", title: "Discover", text: "Find an AI agent that matches your needs — search by task, category or integration." },
  { icon: "layers", title: "Choose", text: "Compare features, pricing and capabilities, and read exactly what each agent can and cannot do." },
  { icon: "rocket", title: "Deploy", text: "Subscribe, connect your tools, and start using your agent from your dashboard." },
];
export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-24 rounded-3xl bg-white px-5 py-10 ring-1 ring-border sm:px-10" aria-labelledby="how-title">
      <SectionHead id="how-title" eyebrow="How it works" title="From idea to working agent in three steps" />
      <ol className="grid gap-4 md:grid-cols-3 md:gap-6">
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative rounded-2xl bg-slate-50 p-6">
            <div className="flex items-center gap-3"><span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-white"><Icon name={s.icon} /></span><span className="num text-sm font-bold text-slate-400">0{i + 1}</span></div>
            <h3 className="mt-4 text-lg font-bold">{s.title}</h3><p className="mt-1 text-sm text-slate-600">{s.text}</p>
          </li>))}
      </ol>
    </section>
  );
}

/* ------------------------------------------------------------------ Collections (tabs) */
export function Collections() {
  const [tab, setTab] = useState<Collection>("bestseller");
  const list = AGENTS.filter((a) => a.collections.includes(tab)).slice(0, 3);
  return (
    <section aria-labelledby="col-title">
      <SectionHead id="col-title" eyebrow="Collections" title="Popular and trending" action={<Link href={`/agents?collection=${tab}`} className="btn-ghost">See all <Icon name="arrow" size={16} /></Link>} />
      <div role="tablist" aria-label="Agent collections" className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {COLLECTIONS.map((c) => (
          <button key={c.id} role="tab" id={`tab-${c.id}`} aria-selected={tab === c.id} aria-controls="collection-panel" onClick={() => setTab(c.id)}
            className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold transition-colors ${tab === c.id ? "bg-ink text-white" : "border border-border bg-white text-slate-700 hover:bg-slate-50"}`}>{c.label}</button>))}
      </div>
      <div id="collection-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{list.map((a) => <AgentCard key={a.slug} agent={a} />)}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ Creator CTA */
export function CreatorCta() {
  return (
    <section className="hero-glow relative overflow-hidden rounded-3xl px-6 py-12 text-white sm:px-12" aria-labelledby="creator-title">
      <div className="relative grid items-center gap-8 md:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 id="creator-title" className="text-3xl font-bold tracking-tight sm:text-4xl">Build an Agent. Reach More Customers.</h2>
          <p className="mt-3 max-w-xl text-slate-300">Publish your AI agent, set your pricing, and connect with users looking for solutions. Every listing is benchmarked on Malaysian data, so quality earns trust.</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row"><Link href="/developer" className="btn min-h-12 bg-white px-6 text-ink hover:bg-slate-100">Become a Creator</Link><Link href="/info/docs" className="btn min-h-12 border border-white/25 px-6 text-white hover:bg-white/10">Read the docs</Link></div>
        </div>
        <ul className="space-y-3 text-sm">
          {["Hosted or bring-your-own webhook", "Independent, repeatable scorecard", "You keep 70–85% of every paid run"].map((t) => <li key={t} className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3"><Icon name="check" className="text-emerald-400" />{t}</li>)}
        </ul>
      </div>
    </section>
  );
}
