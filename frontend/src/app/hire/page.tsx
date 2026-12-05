"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import JobForm from "@/components/hire/JobForm";
import StepRail from "@/components/StepRail";
import { api, type Category } from "@/lib/api";
import { useLang } from "@/lib/i18n";

function Hire() {
  const q = useSearchParams();
  const { lang } = useLang();
  const [cats, setCats] = useState<Category[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { api<Category[]>("/v1/categories").then(setCats).catch((e) => setErr(e.message)); }, []);

  return (
    <>
      <StepRail current={1} />
      <header className="mb-4">
        <p className="text-xs font-bold uppercase tracking-wider text-accent">{lang === "bm" ? "Langkah 1 · Borang kerja" : "Step 1 · Job form"}</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{lang === "bm" ? "Upah AI untuk satu kerja" : "Hire an AI for a job"}</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          {lang === "bm" ? "Tampal atau muat naik data anda. Kami padankan AI yang diuji pada data seperti anda dan beri anggaran harga untuk kerja ini."
            : "Paste or upload your data. We match AI freelancers tested on data like yours, and price this exact job."}</p>
      </header>
      {err && <p role="alert" className="rounded-xl bg-danger-bg p-3 text-sm text-danger">{err}</p>}
      {!cats && !err && <div className="card h-96 animate-pulse bg-slate-100" />}
      {cats && <JobForm categories={cats} initialCategory={q.get("category") ?? ""} />}
    </>
  );
}

export default function Page() {
  return <Suspense fallback={<div className="card h-96 animate-pulse bg-slate-100" />}><Hire /></Suspense>;
}
