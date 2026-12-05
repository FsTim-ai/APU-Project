"use client";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import StepRail from "@/components/StepRail";
import ResultCard, { type RunState } from "@/components/ResultCard";
import CheckoutModal from "@/components/CheckoutModal";
import { api, streamCompare, loadStoredQuote, ApiError, type Category, type Sample, type Service } from "@/lib/api";
import { useLang } from "@/lib/i18n";

type Data = { category: Category; services: Service[]; samples: Sample[] };
type Diff = { fields: { label: string; values: Record<string, string>; differs: string[] }[]; discrepancies: string[] };

const fmtVal = (label: string, v?: string) => (v == null ? "—" : label.includes("(sen)") && /^\d+$/.test(v) ? (Number(v) / 100).toLocaleString("en-MY", { minimumFractionDigits: 2 }) : v);

function Sandbox() {
  const q = useSearchParams();
  const cat = q.get("cat") ?? "";
  const vids = useMemo(() => (q.get("v") ?? "").split(",").filter(Boolean), [q]);
  const fromQuote = q.get("item") === "quote";
  const { t } = useLang();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sampleId, setSampleId] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [pii, setPii] = useState(true);
  const [failSvc, setFailSvc] = useState<string>("");
  const [running, setRunning] = useState(false);
  const [runs, setRuns] = useState<Record<string, RunState>>({});
  const [diff, setDiff] = useState<Diff | null>(null);
  const [started, setStarted] = useState(false);
  const [rent, setRent] = useState<Service | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => { if (!cat) return; api<Data>(`/v1/categories/${cat}/services`).then((d) => { setData(d); setSampleId(d.samples[0]?.id ?? null); }).catch((e) => setErr(e.message)); }, [cat]);
  useEffect(() => () => abort.current?.abort(), []);
  // Demo from the matches page: run this freelancer on the SME's own first item.
  useEffect(() => { if (fromQuote) setCustom(loadStoredQuote()?.request.items?.[0] ?? ""); }, [fromQuote]);

  const picked = useMemo(() => vids.map((id) => data?.services.find((s) => s.verified_version?.id === id)).filter(Boolean) as Service[], [vids, data]);
  const sample = data?.samples.find((s) => s.id === sampleId);
  const hasWebhook = picked.some((s) => s.execution_mode === "WEBHOOK");
  const step = diff ? 6 : started ? 5 : 4;

  async function run() {
    abort.current?.abort(); const ac = new AbortController(); abort.current = ac;
    setRunning(true); setErr(null); setDiff(null); setStarted(true); setRuns({});
    const useCustom = custom.trim().length > 0;
    try {
      await streamCompare({ category_slug: cat, version_ids: vids, sample_id: useCustom ? null : sampleId, custom_text: useCustom ? custom : null, pii_mask: pii, simulate_failure_for: failSvc || null }, (e) => {
        if (e.type === "stage") setRuns((r) => ({ ...r, [e.version_id]: { ...r[e.version_id], stage: e.stage, elapsed: e.elapsed_ms, status: "RUNNING" } }));
        else if (e.type === "result") setRuns((r) => ({ ...r, [e.version_id]: { status: e.status, output: e.output, citations: e.citations, latency_ms: e.latency_ms, error: e.error, pii_redacted_count: e.pii_redacted_count } }));
        else if (e.type === "diff") setDiff(e as unknown as Diff);
      }, ac.signal);
    } catch (e) { if ((e as Error).name !== "AbortError") setErr(e instanceof ApiError ? e.message : "Stream failed"); } finally { setRunning(false); }
  }

  if (!cat || vids.length < (fromQuote ? 1 : 2)) return <div className="card p-6 text-center"><p>Pick 2–3 services to compare first.</p><Link className="btn-primary mt-3" href="/">{t("back")}</Link></div>;
  if (err && !data) return <p role="alert" className="rounded-xl bg-danger-bg p-3 text-danger">{err}</p>;
  if (!data) return <div className="card h-64 animate-pulse bg-slate-100" />;
  const cols = picked.length === 3 ? "md:grid-cols-2 xl:grid-cols-3" : "md:grid-cols-2";
  const nameOf = (id: string) => picked.find((s) => s.verified_version!.id === id)?.name ?? id;

  return (
    <>
      <StepRail current={step} />
      <Link href={fromQuote ? "/hire/matches" : `/tasks/${cat}`} className="mb-2 inline-flex min-h-11 items-center text-sm text-primary">‹ {t("back")}</Link>
      <section className="card p-3 sm:p-4">
        <h1 className="mb-2 text-base font-bold sm:text-lg">{t("sampleInput")}</h1>
        <div role="tablist" aria-label="Samples" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-2">
          {data.samples.map((s) => <button key={s.id} role="tab" aria-selected={sampleId === s.id && !custom} onClick={() => { setSampleId(s.id); setCustom(""); }}
            className={`min-h-11 shrink-0 rounded-xl border px-3 text-left text-xs font-medium sm:text-sm ${sampleId === s.id && !custom ? "border-primary bg-blue-50 text-primary" : "border-border"}`}>{s.title}</button>)}
        </div>
        <div className="grid gap-3 lg:grid-cols-2">
          <div><pre className="num max-h-56 overflow-auto whitespace-pre-wrap rounded-xl border border-dashed border-border bg-slate-50 p-3 text-xs sm:text-sm">{custom.trim() ? custom : sample?.text}</pre>
            {sample && !custom && <p className="mt-1 text-xs text-muted">💡 {sample.hint}</p>}</div>
          <div><label htmlFor="cust" className="mb-1 block text-sm font-medium">{t("customInput")}</label>
            <textarea id="cust" className="input min-h-24" maxLength={2000} value={custom} onChange={(e) => setCustom(e.target.value)} />
            <p className="num text-right text-xs text-muted">{custom.length}/2000</p></div>
        </div>
        <div className="mt-2 flex flex-col gap-2 text-sm sm:flex-row sm:flex-wrap sm:items-center">
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-blue-600" checked={pii} onChange={(e) => setPii(e.target.checked)} />🛡 {t("piiMask")}{hasWebhook && <span className="pill bg-warning-bg text-warning">recommended</span>}</label>
          <label className="flex min-h-11 items-center gap-2 text-muted"><span>Demo: force failure on</span>
            <select className="input w-auto" value={failSvc} onChange={(e) => setFailSvc(e.target.value)}><option value="">none</option>{picked.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}</select></label>
        </div>
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-white/95 p-3 backdrop-blur md:static md:my-4 md:border-0 md:bg-transparent md:p-0">
        <div className="mx-auto max-w-7xl safe-bottom md:pb-0"><button className="btn-cta w-full md:w-auto" onClick={run} disabled={running}>{running ? t("running") : `${t("runCompare")} →`}</button></div>
      </div>
      {err && <p role="alert" className="mb-3 rounded-xl bg-danger-bg p-3 text-sm text-danger">{err}</p>}

      {started && <>
        <div className={`grid grid-cols-1 gap-4 ${cols}`}>
          {picked.map((s) => <ResultCard key={s.slug} service={s} run={runs[s.verified_version!.id]} category={cat} disclaimer={data.category.disclaimer}
            differs={new Set(diff?.fields.filter((f) => f.differs.includes(s.verified_version!.id)).map((f) => f.label))} onRent={() => setRent(s)} />)}
        </div>
        {diff && diff.fields.length > 0 && (
          <section className="card mt-4 overflow-hidden" aria-label="Field comparison">
            <h2 className="border-b border-border bg-slate-50 p-3 text-sm font-bold">Field-by-field comparison {diff.discrepancies.length > 0 && <span className="pill ml-2 bg-warning-bg text-warning">{diff.discrepancies.length} discrepancies</span>}</h2>
            <div className="overflow-x-auto"><table className="w-full min-w-[32rem] text-left text-sm"><thead className="text-xs text-muted"><tr><th className="p-2">Field</th>{picked.map((s) => <th key={s.slug} className="p-2">{s.name}</th>)}</tr></thead>
              <tbody>{diff.fields.map((f) => <tr key={f.label} className="border-t border-border"><th scope="row" className="p-2 text-xs font-medium text-muted">{f.label.replace(" (sen)", "")}</th>
                {picked.map((s) => { const id = s.verified_version!.id; const val = f.values[id]; const bad = f.differs.includes(id); return <td key={id} className={`num p-2 ${bad ? "bg-warning-bg font-semibold text-warning" : ""}`}>{fmtVal(f.label, val)}{bad && " ⚠"}</td>; })}</tr>)}</tbody></table></div>
          </section>)}
        <p className="mt-3 text-xs text-muted">Free sandbox runs are not charged. {Object.values(runs).some((r) => r.status && r.status !== "RUNNING" && r.status !== "COMPLETED") && "Failed services show RM 0.00 charged."} Services: {picked.map((s) => nameOf(s.verified_version!.id)).join(" · ")}</p>
      </>}
      <CheckoutModal service={rent} onClose={() => setRent(null)} />
    </>
  );
}

export default function Page() { return <Suspense fallback={<div className="card h-64 animate-pulse bg-slate-100" />}><Sandbox /></Suspense>; }
