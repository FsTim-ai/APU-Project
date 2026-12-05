"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import StepRail from "@/components/StepRail";
import { TierBadge } from "@/components/Badges";
import { api, ApiError, type Category } from "@/lib/api";
import { rm } from "@/lib/format";
import { useLang } from "@/lib/i18n";

type MatchRes = { matched: boolean; message: string; cross_border: boolean; max_budget_rm: number | null; sample_prompts?: string[];
  categories: { slug: string; title_en: string; title_bm: string; services: { slug: string; name: string; tier: string; composite: number; price_per_run_sen: number; monthly_plan_price_sen: number | null; privacy: string }[] }[] };

const EXAMPLES = [
  "Kedai saya dekat JB jual sparepart pergi SG juga, customer WhatsApp BM campur Mandarin, resit supplier pula bersepah nak sedia MyInvois. Bajet bawah RM60 sebulan.",
  "I sell homeware on Shopee MY & SG. Need help replying customers in Manglish. Budget RM50/month.",
  "我的店需要把供应商的发票整理成 MyInvois 格式，预算 RM60",
];
const BUDGETS = [0, 30, 50, 60, 100];

export default function Home() {
  const { t, lang } = useLang();
  const [cats, setCats] = useState<Category[]>([]);
  const [text, setText] = useState("");
  const [budget, setBudget] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<MatchRes | null>(null);

  useEffect(() => { api<Category[]>("/v1/categories").then(setCats).catch((e) => setErr(e.message)); }, []);

  async function find() {
    if (text.trim().length < 3) return;
    setBusy(true); setErr(null);
    try { setRes(await api<MatchRes>("/v1/match", { method: "POST", body: JSON.stringify({ text, budget_rm: budget || null }) })); }
    catch (e) { setErr(e instanceof ApiError ? e.message : "Match failed"); } finally { setBusy(false); }
  }

  return (
    <>
      <StepRail current={1} />
      <section className="rounded-3xl bg-gradient-to-br from-navy-900 to-navy-600 p-5 text-white sm:p-8 lg:p-10">
        <h1 className="max-w-3xl text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">{t("heroTitle")}</h1>
        <p className="mt-2 max-w-2xl text-sm text-cream-200 sm:text-base">{t("heroSub")}</p>
        <div className="mt-5 rounded-2xl bg-white p-3 text-foreground shadow-lg sm:p-4">
          <label htmlFor="biz" className="mb-1 flex items-center gap-2 text-sm font-semibold">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#14213d" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></svg>{t("describe")}</label>
          <textarea id="biz" className="input min-h-28 resize-y" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000}
            placeholder="Kedai saya jual barang dapur ke SG, customer WhatsApp BM campur Cina, resit supplier nak masuk MyInvois. Bajet RM50/bulan…" />
          <div className="mt-2 flex flex-wrap gap-1.5">{EXAMPLES.map((e, i) => <button key={i} onClick={() => setText(e)} className="min-h-9 rounded-full border border-border bg-slate-50 px-3 text-xs text-muted hover:bg-slate-100">Example {i + 1}</button>)}</div>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="flex items-center gap-2 text-sm"><span className="font-medium">{t("budget")}</span>
              <select className="input w-auto" value={budget} onChange={(e) => setBudget(+e.target.value)}>{BUDGETS.map((b) => <option key={b} value={b}>{b ? `≤ RM ${b}/mo` : t("anyBudget")}</option>)}</select></label>
            <button className="btn-cta sm:ml-auto" onClick={find} disabled={busy || text.trim().length < 3}>{busy ? t("matching") : `${t("match")} →`}</button>
          </div>
        </div>
      </section>

      {err && <p role="alert" className="mt-4 rounded-xl bg-danger-bg p-3 text-sm text-danger">{err}</p>}

      {res && (
        <section className="card mt-5 p-4 sm:p-5" aria-live="polite">
          <p className="text-sm sm:text-base">{res.message}</p>
          {res.matched ? res.categories.map((c) => (
            <div key={c.slug} className="mt-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">{lang === "bm" ? c.title_bm : c.title_en}</h3><span className="flex flex-wrap gap-2"><Link href={`/tasks/${c.slug}`} className="btn-ghost">{t("compareScorecards")}</Link><Link href={`/hire?category=${c.slug}`} className="btn-cta">Continue with the job form →</Link></span></div>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {c.services.length === 0 && <li className="text-sm text-muted">No service fits that budget — try a higher budget or pay-per-use.</li>}
                {c.services.map((s, i) => (
                  <li key={s.slug} className="rounded-xl border border-border p-3"><div className="flex items-center justify-between gap-2"><span className="text-sm font-semibold">{i === 0 && "★ "}{s.name}</span><TierBadge tier={s.tier} score={s.composite} /></div>
                    <div className="num mt-1 text-xs text-muted">{rm(s.price_per_run_sen)}/run{s.monthly_plan_price_sen ? ` · ${rm(s.monthly_plan_price_sen, 0)}/mo` : ""}</div></li>))}
              </ul>
            </div>)) : <div className="mt-3 flex flex-wrap gap-2">{res.sample_prompts?.map((p) => <button key={p} className="btn-ghost text-left" onClick={() => setText(p)}>{p}</button>)}</div>}
        </section>
      )}

      <h2 className="mb-3 mt-8 text-lg font-bold">{t("browse")}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        {cats.map((c) => (
          <Link key={c.slug} href={`/tasks/${c.slug}`} className="card group flex flex-col p-5 transition-shadow hover:shadow-md">
            <h3 className="text-lg font-bold group-hover:text-primary">{lang === "bm" ? c.title_bm : c.title_en}</h3>
            <p className="mt-1 text-sm text-muted">{c.description_en}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{c.supported_languages.map((l) => <span key={l} className="pill bg-slate-100 text-muted">{l}</span>)}</div>
            <div className="num mt-4 flex items-center justify-between text-sm"><span>{c.service_count} {t("testedServices")} · {t("fromPrice")} {rm(c.from_price_sen)}{t("perRun")}</span><span className="font-semibold text-primary">{t("compareScorecards")} →</span></div>
          </Link>))}
        {cats.length === 0 && !err && [0, 1].map((i) => <div key={i} className="card h-40 animate-pulse bg-slate-100" />)}
      </div>
    </>
  );
}
