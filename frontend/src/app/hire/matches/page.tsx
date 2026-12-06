"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import EvidenceDrawer from "@/components/EvidenceDrawer";
import MatchCard from "@/components/hire/MatchCard";
import StepRail from "@/components/StepRail";
import TopupModal from "@/components/hire/TopupModal";
import { api, createQuote, createTask, loadStoredQuote, saveStoredQuote, ApiError,
  type Match, type Priority, type Service, type StoredQuote } from "@/lib/api";
import { useLang } from "@/lib/i18n";

const SEG: Record<string, string> = { CNY: "RMB", ZH: "中文", MANGLISH: "Manglish" };
const NOUN: Record<string, string> = { "myinvois-receipt-extraction": "receipts", "multilingual-customer-replies": "chats" };
const PRIORITIES: { id: Priority; label: string }[] = [
  { id: "QUALITY", label: "Best quality" }, { id: "BALANCED", label: "Balanced" }, { id: "PRICE", label: "Lowest price" }];

type Topup = { slug: string; needSen: number };

function Matches() {
  const router = useRouter();
  const demo = useSearchParams().get("demo") === "1";
  const { lang } = useLang();
  const [stored, setStored] = useState<StoredQuote | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [services, setServices] = useState<Service[]>([]);
  const [portfolio, setPortfolio] = useState<Service | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [topup, setTopup] = useState<Topup | null>(null);
  const [forceOverrun, setForceOverrun] = useState(false);

  useEffect(() => { setStored(loadStoredQuote()); setLoaded(true); }, []);
  // The backend picks the category from the job title + details; older saved quotes only have it on the request.
  const category = stored?.quote.category_slug ?? stored?.request.category_slug ?? "";
  useEffect(() => {
    if (category) api<{ services: Service[] }>(`/v1/categories/${category}/services`).then((d) => setServices(d.services)).catch(() => setServices([]));
  }, [category]);

  if (!loaded) return <div className="card h-96 animate-pulse bg-slate-100" />;
  if (!stored) return <div className="card p-6 text-center"><p>Start with the job form so we can price your task.</p><Link className="btn-cta mt-3" href="/hire">Open the job form →</Link></div>;

  const { request, quote } = stored;
  const tp = quote.task_profile;
  const mostlyZh = (tp.segment_share.ZH ?? 0) >= 0.5;
  const reasonOf = (m: Match) => (mostlyZh ? m.reason.zh : lang === "bm" ? m.reason.bm : m.reason.en);
  const summary = [`${tp.n_items} ${NOUN[category] ?? "items"}`,
    ...Object.entries(tp.segment_share).map(([s, v]) => `${SEG[s] ?? s} ${Math.round(v * 100)}%`),
    `~${tp.total_input_tokens.toLocaleString()} input tokens`].join(" · ");

  async function requote(priority: Priority) {
    setBusy("requote"); setErr(null);
    try {
      const next = { ...request, priority };
      const q = await createQuote(next);
      const s = { request: next, quote: q };
      saveStoredQuote(s); setStored(s);
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Could not re-quote"); }
    finally { setBusy(null); }
  }

  async function hire(m: Match) {
    setBusy(m.slug); setErr(null);
    try {
      const t = await createTask(quote.quote_id, m.slug, demo && forceOverrun);
      router.push(`/hire/run/${t.task_id}`);
    } catch (e) {
      setBusy(null);
      if (e instanceof ApiError && e.status === 402) setTopup({ slug: m.slug, needSen: Number(e.data.need_sen) || 0 });
      else if (e instanceof ApiError && (e.status === 410 || e.status === 409)) {
        setErr(`${e.message} Prices refreshed — check them and hire again.`);
        await requote(request.priority ?? "BALANCED");
      } else setErr(e instanceof ApiError ? e.message : "Could not hire");
    }
  }

  const baseline = quote.baseline;
  return (
    <>
      <StepRail current={2} />
      <Link href="/hire" className="mb-2 inline-flex min-h-11 items-center text-sm text-primary">‹ Edit the job form</Link>
      <header className="mb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">Step 2 · Matches for your batch</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Who fits this job best</h1>
        <p className="num mt-1 text-sm text-muted">{summary}</p>
      </header>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium">What matters most:</span>
        {PRIORITIES.map((p) => (
          <button key={p.id} type="button" aria-pressed={(request.priority ?? "BALANCED") === p.id} disabled={busy === "requote"} onClick={() => requote(p.id)}
            className={`min-h-10 rounded-xl border px-3 text-sm font-medium ${(request.priority ?? "BALANCED") === p.id ? "border-primary bg-primary text-cream-50" : "border-border bg-white"}`}>{p.label}</button>))}
        {request.privacy_strict && <span className="pill bg-primary-soft text-primary">Data stays inside kedAI</span>}
        {demo && <label className="ml-auto flex min-h-10 items-center gap-2 text-sm text-muted">
          <input type="checkbox" className="h-5 w-5 accent-blue-600" checked={forceOverrun} onChange={(e) => setForceOverrun(e.target.checked)} />Demo: force over-estimate</label>}
      </div>

      {quote.coverage_gaps.map((g) => <p key={g.segment} role="note" className="mb-3 rounded-xl bg-warning-bg p-3 text-sm text-warning">
        No freelancer has been tested on {SEG[g.segment] ?? g.segment} items yet ({Math.round(g.share * 100)}% of your batch). Their accuracy on those is unknown.</p>)}
      {err && <p role="alert" className="mb-3 rounded-xl bg-danger-bg p-3 text-sm text-danger">{err}</p>}

      <div className="space-y-3" aria-busy={busy === "requote"}>
        {quote.matches.length === 0 && <div className="card p-5 text-sm">No freelancer fits these settings. Try a higher budget or untick the privacy box.</div>}
        {quote.matches.map((m) => (
          <MatchCard key={m.slug} match={m} reason={reasonOf(m)} hiring={busy === m.slug}
            demoHref={`/sandbox?cat=${category}&v=${encodeURIComponent(m.version_id)}&item=quote`}
            onPortfolio={() => setPortfolio(services.find((s) => s.slug === m.slug) ?? null)} onHire={() => hire(m)} />))}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-border p-3 text-sm text-muted">
        <span><strong className="text-foreground">{baseline.name}</strong> ({baseline.tool}) · reference only, not hireable</span>
        <span className="num">{baseline.scorecard ? `${Math.round(baseline.scorecard.composite_score)}% · ${baseline.scorecard.passed_cases}/${baseline.scorecard.total_cases} cases` : "Not yet measured"}</span>
      </div>

      {quote.excluded.length > 0 && <details className="card mt-3 p-3 text-sm">
        <summary className="cursor-pointer font-semibold">Not shown ({quote.excluded.length})</summary>
        <ul className="mt-2 space-y-1">{quote.excluded.map((e) => <li key={e.slug}><strong>{e.name}</strong> · <span className="text-muted">{e.reason_en}</span></li>)}</ul>
      </details>}

      <p className="mt-4 text-xs text-muted">Prices are per task, from each freelancer&apos;s measured token usage. The charge can be lower than the minimum; about 1 in 50 tasks reaches the maximum, and then the task pauses and asks you first. Quote valid until {new Date(quote.expires_at).toLocaleTimeString("en-MY")}.</p>

      <EvidenceDrawer service={portfolio} onClose={() => setPortfolio(null)} />
      {topup && <TopupModal key={`${topup.slug}-${topup.needSen}`} open serviceSlug={topup.slug} needSen={topup.needSen} onClose={() => setTopup(null)}
        onPaid={() => { const m = quote.matches.find((x) => x.slug === topup.slug); setTopup(null); if (m) hire(m); }} />}
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="card h-96 animate-pulse bg-slate-100" />}><Matches /></Suspense>;
}
