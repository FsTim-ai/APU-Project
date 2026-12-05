"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import StepRail from "@/components/StepRail";
import TrustMatrix from "@/components/TrustMatrix";
import EvidenceDrawer from "@/components/EvidenceDrawer";
import { api, type Category, type Sample, type Service } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { perItem } from "@/lib/format";

type Data = { category: Category; services: Service[]; samples: Sample[] };

export default function TaskPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { t, lang } = useLang();
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [sort, setSort] = useState<"quality" | "price" | "privacy">("quality");
  const [onlyEnforced, setOnlyEnforced] = useState(false);
  const [evidence, setEvidence] = useState<Service | null>(null);

  useEffect(() => { api<Data>(`/v1/categories/${slug}/services`).then(setData).catch((e) => setErr(e.message)); }, [slug]);

  const services = useMemo(() => {
    let l = (data?.services ?? []).filter((s) => s.verified_version);
    if (onlyEnforced) l = l.filter((s) => s.verified_version!.privacy.enforcement === "PLATFORM_ENFORCED");
    return [...l].sort((a, b) => sort === "quality" ? b.verified_version!.scorecard!.composite_score - a.verified_version!.scorecard!.composite_score
      : sort === "price" ? (a.item_likely_sen ?? Infinity) - (b.item_likely_sen ?? Infinity)
      : Number(b.verified_version!.privacy.enforcement === "PLATFORM_ENFORCED") - Number(a.verified_version!.privacy.enforcement === "PLATFORM_ENFORCED"));
  }, [data, sort, onlyEnforced]);

  const toggle = (id: string) => setSelected((s) => s.includes(id) ? s.filter((x) => x !== id) : s.length < 3 ? [...s, id] : s);
  const go = () => router.push(`/sandbox?cat=${slug}&v=${selected.join(",")}`);

  if (err) return <p role="alert" className="rounded-xl bg-danger-bg p-3 text-danger">{err}</p>;
  if (!data) return <div className="card h-64 animate-pulse bg-slate-100" />;
  const c = data.category;
  return (
    <>
      <StepRail current={2} />
      <Link href="/" className="mb-2 inline-flex min-h-11 items-center text-sm text-primary">‹ {t("back")}</Link>
      <h1 className="text-xl font-bold sm:text-2xl">{lang === "bm" ? c.title_bm : c.title_en}</h1>
      <p className="mb-2 mt-1 text-sm text-muted">{c.description_en}</p>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="num text-sm">{t("fromPrice")} <strong>{perItem(c.from_item_sen)}</strong> {lang === "bm" ? "(anggaran)" : "(likely)"}</span>
        <Link href={`/hire?category=${slug}`} className="btn-cta min-h-10">{t("startJob")} →</Link>
      </div>
      {c.disclaimer && <p className="mb-3 rounded-lg bg-warning-bg px-3 py-2 text-xs font-medium text-warning">{c.disclaimer}</p>}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm"><span className="text-muted">{t("sortBy")}</span>
          <select className="input w-auto" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}><option value="quality">{t("quality")}</option><option value="price">{t("pricing")}</option><option value="privacy">{t("privacy")}</option></select></label>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="h-5 w-5 accent-blue-600" checked={onlyEnforced} onChange={(e) => setOnlyEnforced(e.target.checked)} />Platform-Enforced only</label>
      </div>
      <TrustMatrix services={services} selected={selected} onToggle={toggle} onEvidence={setEvidence} />
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-white/95 p-3 backdrop-blur md:static md:mt-4 md:border-0 md:bg-transparent md:p-0">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 safe-bottom md:justify-end">
          <span className="text-sm text-muted">{selected.length ? `${selected.length}/3` : t("selectUpTo")}</span>
          <button className="btn-cta" disabled={selected.length < 2} onClick={go}>{t("compareSel")} ({selected.length}) →</button>
        </div>
      </div>
      <EvidenceDrawer service={evidence} onClose={() => setEvidence(null)} />
    </>
  );
}
