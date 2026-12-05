"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import ItemsInput, { MAX_CHARS, MAX_ITEMS } from "./ItemsInput";
import { api, createQuote, saveStoredQuote, splitItems, ApiError, type Category, type Priority, type Sample, type TaskQuoteIn } from "@/lib/api";
import { useLang } from "@/lib/i18n";

const RECEIPTS = "myinvois-receipt-extraction";
const PRIORITIES: { id: Priority; en: string; bm: string }[] = [
  { id: "QUALITY", en: "Best quality", bm: "Kualiti terbaik" },
  { id: "BALANCED", en: "Balanced", bm: "Seimbang" },
  { id: "PRICE", en: "Lowest price", bm: "Harga terendah" },
];

type Props = { categories: Category[]; initialCategory: string };

/** The job form (form-first design §6.1): the items plus what matters to the SME. */
export default function JobForm({ categories, initialCategory }: Props) {
  const router = useRouter();
  const { lang } = useLang();
  const [category, setCategory] = useState(initialCategory || RECEIPTS);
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

  useEffect(() => {
    api<{ samples: Sample[] }>(`/v1/categories/${category}/services`).then((d) => setSamples(d.samples.map((s) => s.text))).catch(() => setSamples([]));
  }, [category]);

  const items = splitItems(text);
  const isReceipts = category === RECEIPTS;
  const invalid = items.length === 0 || items.length > MAX_ITEMS || items.some((t) => t.length > MAX_CHARS);

  function details(): Record<string, string | boolean> {
    return isReceipts ? { home_currency: homeCurrency, sst_registered: sst, suggest_lhdn_codes: lhdn }
      : { shop_policy: policy, tone, reply_language: replyLang };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (invalid) { setErr(items.length === 0 ? "Add at least one item." : "Check the item limits above."); return; }
    const budget = Number(budgetRm);
    const request: TaskQuoteIn = { category_slug: category, items, details: details(), priority, privacy_strict: privacy,
      budget_sen: budgetRm && budget > 0 ? Math.round(budget * 100) : null };
    setBusy(true); setErr(null);
    try {
      const quote = await createQuote(request);
      saveStoredQuote({ request, quote });
      router.push("/hire/matches");
    } catch (ex) {
      setErr(ex instanceof ApiError ? ex.message : "Could not get a quote");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[1fr_20rem]" noValidate>
      <section className="card space-y-4 p-4 sm:p-5">
        <fieldset>
          <legend className="mb-2 text-sm font-bold">{lang === "bm" ? "Jenis kerja" : "What's the job?"}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {categories.map((c) => (
              <label key={c.slug} className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-3 ${category === c.slug ? "border-primary bg-blue-50" : "border-border bg-white"}`}>
                <input type="radio" name="category" className="mt-1 h-4 w-4 accent-blue-600" checked={category === c.slug}
                  onChange={() => { setCategory(c.slug); setText(""); }} />
                <span><span className="block text-sm font-semibold">{lang === "bm" ? c.title_bm : c.title_en}</span>
                  <span className="block text-xs text-muted">{c.service_count} tested AI freelancers</span></span>
              </label>))}
          </div>
        </fieldset>
        <ItemsInput category={category} value={text} onChange={setText} samples={samples} />
        <p className="text-xs text-muted">The settings below are saved with your task. The simulated freelancers in this prototype don&apos;t apply them yet.</p>
        {isReceipts ? (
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
