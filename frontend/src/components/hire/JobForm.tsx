"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ItemsInput, { joinItems, MAX_CHARS, MAX_ITEMS } from "./ItemsInput";
import { api, createQuote, getSampleBatch, routeJob, saveStoredQuote, splitItems, ApiError, type Category, type JobRoute, type Priority, type Sample, type SampleBatchKind, type TaskQuoteIn } from "@/lib/api";
import { useLang } from "@/lib/i18n";

const RECEIPTS = "myinvois-receipt-extraction";
const ROUTE_DEBOUNCE_MS = 400;
const MAX_TITLE = 200;
const DEMOS: { kind: SampleBatchKind; en: string; bm: string }[] = [
  { kind: "rmb", en: "Receipts · mostly RMB (10)", bm: "Resit · kebanyakan RMB (10)" },
  { kind: "myr", en: "Receipts · mostly MYR (10)", bm: "Resit · kebanyakan MYR (10)" },
  { kind: "chats", en: "Customer chats (6)", bm: "Chat pelanggan (6)" },
];
const DEMO_SHOP_POLICY = "Delivery Semenanjung RM 8 flat, free above RM 100. Sabah/Sarawak RM 15. Singapore RM 25. Kipas meja stok tinggal 5 unit.";
const PRIORITIES: { id: Priority; en: string; bm: string }[] = [
  { id: "QUALITY", en: "Best quality", bm: "Kualiti terbaik" },
  { id: "BALANCED", en: "Balanced", bm: "Seimbang" },
  { id: "PRICE", en: "Lowest price", bm: "Harga terendah" },
];

type Props = { categories: Category[]; initialCategory: string };

/** The job form (form-first design §6.1): the job in the SME's own words, the job details, and what matters to them.
 * The job title + details pick which AI freelancers can do it (POST /v1/tasks/route). */
export default function JobForm({ categories, initialCategory }: Props) {
  const router = useRouter();
  const { lang } = useLang();
  const [jobTitle, setJobTitle] = useState(() => {
    const c = categories.find((x) => x.slug === initialCategory);
    return c ? (lang === "bm" ? c.title_bm : c.title_en) : "";
  });
  const [route, setRoute] = useState<JobRoute | null>(null);
  const [text, setText] = useState("");
  const [samples, setSamples] = useState<string[]>([]);
  const [priority, setPriority] = useState<Priority>("BALANCED");
  const [privacy, setPrivacy] = useState(false);
  const [budgetRm, setBudgetRm] = useState("");
  const [homeCurrency, setHomeCurrency] = useState("MYR");
  const [sst, setSst] = useState(true);
  const [lhdn, setLhdn] = useState(true);
  const [policy, setPolicy] = useState("");
  const [tone, setTone] = useState("Friendly");
  const [replyLang, setReplyLang] = useState("Same as customer");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const items = splitItems(text);
  const itemsKey = items.join("\x1e");
  const hasInput = jobTitle.trim() !== "" || items.length > 0;
  const category = (hasInput && route?.category_slug) || "";

  // Ask the backend which AI freelancers fit, once the SME pauses typing.
  useEffect(() => {
    if (!hasInput) return;
    const ctrl = new AbortController();
    const id = setTimeout(() => {
      routeJob(jobTitle, itemsKey ? itemsKey.split("\x1e") : [], ctrl.signal)
        .then(setRoute)
        .catch(() => { if (!ctrl.signal.aborted) setRoute(null); });
    }, ROUTE_DEBOUNCE_MS);
    return () => { clearTimeout(id); ctrl.abort(); };
  }, [jobTitle, itemsKey, hasInput]);

  useEffect(() => {
    if (!category) return;
    api<{ samples: Sample[] }>(`/v1/categories/${category}/services`).then((d) => setSamples(d.samples.map((s) => s.text))).catch(() => setSamples([]));
  }, [category]);

  const isReceipts = category === RECEIPTS;

  async function fillDemo(kind: SampleBatchKind) {
    try {
      const b = await getSampleBatch(kind);
      setJobTitle(b.job_title);
      setText(joinItems(b.items));
      if (kind === "chats") setPolicy(DEMO_SHOP_POLICY);
      setErr(null);
    } catch (ex) {
      setErr(ex instanceof ApiError ? ex.message : "Could not load the demo data");
    }
  }

  const itemsInvalid = items.length === 0 || items.length > MAX_ITEMS || items.some((t) => t.length > MAX_CHARS);
  const invalid = itemsInvalid || !category;

  function details(): Record<string, string | boolean> {
    return isReceipts ? { home_currency: homeCurrency, sst_registered: sst, suggest_lhdn_codes: lhdn }
      : { shop_policy: policy, tone, reply_language: replyLang };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (invalid) {
      setErr(items.length === 0 ? "Add the job details." : !category ? "Describe the job so we can find AI freelancers for it." : "Check the item limits above.");
      return;
    }
    const budget = Number(budgetRm);
    // No category_slug: the backend picks it from the same title + details, so the quote never disagrees with the form.
    const request: TaskQuoteIn = { job_title: jobTitle.trim(), items, details: details(), priority, privacy_strict: privacy,
      budget_sen: budgetRm && budget > 0 ? Math.round(budget * 100) : null };
    setBusy(true); setErr(null);
    try {
      const quote = await createQuote(request);
      saveStoredQuote({ request: { ...request, category_slug: quote.category_slug }, quote });
      router.push("/hire/matches");
    } catch (ex) {
      setErr(ex instanceof ApiError ? ex.message : "Could not get a quote");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[1fr_20rem]" noValidate>
      <section className="card space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-border bg-slate-50 p-2.5">
          <span className="text-xs font-bold text-muted">{lang === "bm" ? "Isi data demo:" : "Fill demo data:"}</span>
          {DEMOS.map((d) => (
            <button key={d.kind} type="button" className="btn-ghost min-h-9 text-xs" onClick={() => fillDemo(d.kind)}>{lang === "bm" ? d.bm : d.en}</button>))}
        </div>
        <div>
          <label htmlFor="job-title" className="mb-1 block text-sm font-bold">{lang === "bm" ? "Apa kerjanya?" : "What's the job?"}</label>
          <input id="job-title" className="input" maxLength={MAX_TITLE} value={jobTitle} onChange={(e) => setJobTitle(e.target.value)}
            placeholder={lang === "bm" ? "Contoh: Ekstrak resit supplier untuk MyInvois" : "e.g. Extract supplier receipts for MyInvois"}
            aria-describedby="job-route" />
          <RouteHint id="job-route" route={hasInput ? route : null} lang={lang} />
        </div>
        <ItemsInput category={category} value={text} onChange={setText} samples={samples} />
        {category && <p className="text-xs text-muted">The settings below are saved with your task. The simulated freelancers in this prototype don&apos;t apply them yet.</p>}
        {!category ? null : isReceipts ? (
          <fieldset className="grid gap-3 sm:grid-cols-3">
            <legend className="sr-only">Receipt details</legend>
            <label className="text-sm"><span className="mb-1 block font-medium">Home currency</span>
              <select className="input" value={homeCurrency} onChange={(e) => setHomeCurrency(e.target.value)}>
                {["MYR", "SGD"].map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="flex min-h-11 items-center gap-2 text-sm sm:mt-6"><input type="checkbox" className="h-5 w-5 accent-blue-600" checked={sst} onChange={(e) => setSst(e.target.checked)} />My business is SST-registered</label>
            <label className="flex min-h-11 items-center gap-2 text-sm sm:mt-6"><input type="checkbox" className="h-5 w-5 accent-blue-600" checked={lhdn} onChange={(e) => setLhdn(e.target.checked)} />Suggest LHDN classification codes</label>
          </fieldset>
        ) : (
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">Reply details</legend>
            <label className="text-sm sm:col-span-2"><span className="mb-1 block font-medium">Shop policy (delivery fees MY/SG, stock notes)</span>
              <textarea className="input min-h-20" maxLength={MAX_CHARS} value={policy} onChange={(e) => setPolicy(e.target.value)} placeholder="Delivery Peninsular RM 8 flat, free above RM 100. SG RM 25…" /></label>
            <label className="text-sm"><span className="mb-1 block font-medium">Reply tone</span>
              <select className="input" value={tone} onChange={(e) => setTone(e.target.value)}>{["Friendly", "Formal"].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label className="text-sm"><span className="mb-1 block font-medium">Reply language</span>
              <select className="input" value={replyLang} onChange={(e) => setReplyLang(e.target.value)}>{["Same as customer", "BM", "EN", "中文"].map((x) => <option key={x}>{x}</option>)}</select></label>
          </fieldset>
        )}
      </section>

      <aside className="card h-fit space-y-4 p-4 sm:p-5 lg:sticky lg:top-4">
        <fieldset>
          <legend className="mb-2 text-sm font-bold">{lang === "bm" ? "Apa paling penting?" : "What matters most?"}</legend>
          <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-1">
            {PRIORITIES.map((p) => (
              <button key={p.id} type="button" aria-pressed={priority === p.id} onClick={() => setPriority(p.id)}
                className={`min-h-11 rounded-xl border px-2 text-sm font-medium ${priority === p.id ? "border-primary bg-primary text-cream-50" : "border-border bg-white"}`}>{lang === "bm" ? p.bm : p.en}</button>))}
          </div>
        </fieldset>
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-0.5 h-5 w-5 accent-blue-600" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
          <span><span className="font-medium">My data must stay inside kedAI</span><span className="block text-xs text-muted">Hides freelancers whose privacy is only self-declared.</span></span></label>
        <label className="block text-sm"><span className="mb-1 block font-medium">Maximum budget for this task (optional)</span>
          <span className="flex items-center gap-2"><span className="text-muted">RM</span>
            <input className="input num" inputMode="decimal" type="number" min="0" step="0.5" value={budgetRm} onChange={(e) => setBudgetRm(e.target.value)} placeholder="Any" /></span></label>
        {err && <p role="alert" className="rounded-lg bg-danger-bg p-2 text-sm text-danger">{err}</p>}
        <button type="submit" className="btn-cta w-full" disabled={busy || invalid}>
          {busy ? "Finding matches…" : `See matches & prices for ${items.length || ""} item${items.length === 1 ? "" : "s"} →`}</button>
        <p className="text-xs text-muted">Free. You only pay when you hire, and never more than the quoted maximum without your approval.</p>
      </aside>
    </form>
  );
}

/** Which AI freelancers the job title + details matched, or why none did. */
function RouteHint({ id, route, lang }: { id: string; route: JobRoute | null; lang: string }) {
  if (!route) return <p id={id} className="mt-1 text-xs text-muted">{lang === "bm" ? "Tulis kerjanya; kami pilih AI yang sesuai." : "Describe the job; we pick the AI freelancers that fit."}</p>;
  if (!route.category_slug) return <p id={id} role="status" className="mt-1 rounded-lg bg-warning-bg px-2 py-1 text-xs text-warning">{route.message}</p>;
  const title = lang === "bm" ? route.title_bm : route.title_en;
  return (
    <p id={id} role="status" className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-primary">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
      {title} · {route.service_count} tested AI freelancers
    </p>
  );
}
