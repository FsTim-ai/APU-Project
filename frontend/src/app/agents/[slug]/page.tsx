"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import AgentCard, { AgentAvatar, Stars, useSaved } from "@/components/AgentCard";
import AgentDemo from "@/components/AgentDemo";
import PlanPicker, { useLiveService } from "@/components/PlanPicker";
import HireCard from "@/components/hire/HireCard";
import Icon from "@/components/Icon";
import { PrivacyBadge, TierBadge } from "@/components/Badges";
import { AGENT_BY_SLUG, AGENTS, CATEGORY_BY_ID, MODEL_LABEL, priceLabel } from "@/data/agents";
import { ms } from "@/lib/format";

function H2({ children, id }: { children: React.ReactNode; id?: string }) { return <h2 id={id} className="mb-3 text-xl font-bold tracking-tight">{children}</h2>; }

export default function AgentPage() {
  const { slug } = useParams<{ slug: string }>();
  if (!AGENT_BY_SLUG[slug]) {
    return (
      <div className="card mx-auto max-w-lg px-6 py-14 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100"><Icon name="alert" /></span>
        <h1 className="mt-4 text-xl font-bold">Agent not found</h1><p className="mt-1 text-sm text-muted">This agent may have been removed or the link is wrong.</p>
        <Link href="/agents" className="btn-primary mt-5">Browse all agents</Link></div>
    );
  }
  return <Detail slug={slug} />;
}

function Detail({ slug }: { slug: string }) {
  const agent = AGENT_BY_SLUG[slug];
  const cat = CATEGORY_BY_ID[agent.category];
  const { service, error, loading } = useLiveService(agent);
  const { saved, toggle } = useSaved(agent.slug);
  const related = AGENTS.filter((a) => a.category === agent.category && a.slug !== agent.slug).slice(0, 3);
  const fallback = AGENTS.filter((a) => a.category !== agent.category).slice(0, 3);
  const v = service?.verified_version;
  const sc = v?.scorecard;
  const avg = agent.reviewList.reduce((s, r) => s + r.rating, 0) / agent.reviewList.length;
  const { main, suffix } = priceLabel(agent);

  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <Link href="/agents" className="hover:text-primary">Agents</Link><span aria-hidden="true">/</span>
        <Link href={`/agents?category=${agent.category}`} className="hover:text-primary">{cat.name}</Link><span aria-hidden="true">/</span><span className="font-medium text-foreground" aria-current="page">{agent.name}</span>
      </nav>

      <header className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <AgentAvatar agent={agent} size={72} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{agent.name}</h1>{agent.live ? <span className="pill bg-tier-a-bg text-tier-a">✓ Benchmark verified</span> : <span className="pill bg-slate-100 text-slate-600">Sample listing</span>}</div>
          <p className="mt-1 text-slate-700">{agent.tagline}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="flex items-center gap-1 text-slate-600">by <strong className="text-foreground">{agent.creator}</strong>{agent.creatorVerified && <span className="inline-flex items-center gap-1 text-primary"><Icon name="shield" size={14} />Verified creator</span>}</span>
            <Stars rating={agent.rating} reviews={agent.reviews} />
            <span className="num text-muted">{agent.installs.toLocaleString("en-MY")} installs</span>
            <span className="pill bg-slate-100 text-slate-700">{cat.name}</span><span className="pill bg-primary-soft text-primary">{MODEL_LABEL[agent.model]}</span>
          </div>
        </div>
        <button onClick={toggle} aria-pressed={saved} className="btn-ghost self-start sm:self-center"><Icon name="heart" size={16} className={saved ? "fill-rose-500 text-rose-500" : ""} />{saved ? "Saved" : "Save"}</button>
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem] xl:grid-cols-[1fr_24rem]">
        {/* plan card first on small screens so price is never buried */}
        <div className="lg:order-2">{agent.live ? <HireCard service={service} error={error} /> : <PlanPicker agent={agent} />}</div>

        <div className="min-w-0 space-y-10 lg:order-1">
          <section aria-labelledby="problem"><H2 id="problem">The problem it solves</H2><p className="leading-relaxed text-slate-700">{agent.problem}</p></section>

          <AgentDemo agent={agent} />

          <section aria-labelledby="caps"><H2 id="caps">Key capabilities</H2>
            <ul className="grid gap-3 sm:grid-cols-2">{agent.capabilities.map((c) => <li key={c} className="card flex items-start gap-3 p-4 text-sm"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary"><Icon name="check" size={16} /></span>{c}</li>)}</ul></section>

          <section aria-labelledby="limits"><H2 id="limits">What it can — and can&apos;t — do</H2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4"><h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-tier-a"><Icon name="check" size={16} />Can</h3><ul className="space-y-2 text-sm">{agent.can.map((c) => <li key={c}>{c}</li>)}</ul></div>
              <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-4"><h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-danger"><Icon name="x" size={16} />Can&apos;t</h3><ul className="space-y-2 text-sm">{agent.cannot.map((c) => <li key={c}>{c}</li>)}</ul></div>
            </div>
            <p className="mt-3 flex gap-2 text-xs text-muted"><Icon name="info" size={14} className="mt-0.5 shrink-0" />Agents only act through the integrations and permissions you grant. Always review outputs before relying on them for important decisions.</p>
          </section>

          {agent.live && (
            <section aria-labelledby="score"><H2 id="score">Verified scorecard</H2>
              {loading && <div className="card h-40 animate-pulse bg-slate-100" />}
              {error && <div role="alert" className="card flex items-start gap-3 border-danger/30 bg-danger-bg p-4 text-sm text-danger"><Icon name="alert" className="shrink-0" /><div><p className="font-semibold">Couldn&apos;t load the live scorecard</p><p>{error}</p></div></div>}
              {sc && v && (
                <div className="card p-5">
                  <div className="flex flex-wrap items-center gap-2"><TierBadge tier={v.tier} score={sc.composite_score} /><PrivacyBadge v={v} /><span className="num text-xs text-muted">v{v.version_number} · {v.config_hash}</span></div>
                  <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[["Hidden cases passed", `${sc.passed_cases}/${sc.total_cases}`], ["Field accuracy", `${sc.schema_field_score}%`], ["Latency p95", ms(sc.latency_p95_ms)], ["Failure rate", `${sc.error_rate_pct}%`]].map(([k, val]) => <div key={k} className="rounded-xl bg-slate-50 p-3"><dt className="text-xs text-muted">{k}</dt><dd className="num text-lg font-bold">{val}</dd></div>)}
                  </dl>
                  <ul className="mt-4 space-y-2">{Object.entries(sc.language_breakdown).map(([k, val]) => <li key={k} className="text-sm"><div className="mb-1 flex justify-between"><span>{k}</span><span className="num font-semibold">{val}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-primary to-violet" style={{ width: `${val}%` }} /></div></li>)}</ul>
                  <p className="mt-4 text-xs text-muted">Scored on {sc.total_cases} hidden Malaysian test cases (never shown to creators). {v.privacy.enforcement === "SELF_DECLARED" ? "Privacy is declared by the creator, not enforced by kedAI." : "Data stays in Singapore on kedAI-controlled storage."}</p>
                  <div className="mt-4 flex flex-col gap-2 sm:flex-row"><Link href={`/tasks/${agent.live!.categorySlug}`} className="btn-primary">Compare with similar agents</Link><Link href={`/sellers/${service!.seller.id}`} className="btn-ghost">View creator profile</Link></div>
                </div>)}
            </section>)}

          <section aria-labelledby="integrations"><H2 id="integrations">Integrations</H2>
            <ul className="flex flex-wrap gap-2">{agent.integrations.map((i) => <li key={i} className="flex min-h-10 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-medium"><Icon name="plug" size={16} className="text-primary" />{i}</li>)}</ul>
            <p className="mt-2 text-xs text-muted">Integrations require your authorisation and the permissions of the connected service.</p></section>

          <section aria-labelledby="setup"><H2 id="setup">Setup requirements</H2>
            <ol className="space-y-3">{agent.setup.map((s, i) => <li key={s} className="flex items-start gap-3"><span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-xs font-bold text-white">{i + 1}</span><span className="pt-0.5 text-sm">{s}</span></li>)}</ol></section>

          <section aria-labelledby="reviews">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><H2 id="reviews">Reviews</H2><span className="flex items-center gap-2 text-sm"><Stars rating={Math.round(avg * 10) / 10} compact /> <span className="text-muted">sample reviews</span></span></div>
            <ul className="grid gap-3 md:grid-cols-2">{agent.reviewList.map((r) => <li key={r.author + r.date} className="card p-4 text-sm"><div className="flex items-center justify-between"><span className="font-semibold">{r.author}</span><Stars rating={r.rating} compact /></div><p className="text-xs text-muted">{r.role} · {new Date(r.date).toLocaleDateString("en-MY", { month: "short", year: "numeric" })}</p><p className="mt-2">{r.text}</p></li>)}</ul></section>

          <section aria-labelledby="faq"><H2 id="faq">Frequently asked questions</H2>
            <div className="divide-y divide-border rounded-2xl border border-border bg-white">{agent.faqs.map((f) => (
              <details key={f.q} className="group p-4"><summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 font-semibold marker:hidden">{f.q}<Icon name="chevron" size={18} className="shrink-0 transition-transform group-open:rotate-180" /></summary><p className="mt-2 text-sm text-slate-600">{f.a}</p></details>))}</div></section>
        </div>
      </div>

      <section className="mt-14" aria-labelledby="related"><H2 id="related">{related.length ? `More in ${cat.name}` : "You might also like"}</H2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{(related.length ? related : fallback).map((a) => <AgentCard key={a.slug} agent={a} />)}</div></section>

      {/* mobile sticky buy bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t border-border bg-white/95 p-3 backdrop-blur lg:hidden">
        <div className="min-w-0"><p className="truncate text-xs text-muted">{agent.name}</p><p className="num text-lg font-bold">{main}<span className="text-xs font-normal text-muted">{suffix}</span></p></div>
        <a href="#plans" className="btn-cta px-6">Choose plan</a>
      </div>
    </>
  );
}
