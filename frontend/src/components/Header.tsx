"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n";

export default function Header() {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const links = [{ href: "/", label: t("home") }, { href: "/workspace", label: t("workspace") }, { href: "/developer", label: t("devStudio") }];
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 font-bold text-primary" aria-label="kedAI home">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" fill="#2563eb" /><path d="M8 7v10M8 12l6-5M8 12l6 5" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>
          <span className="text-lg">ked<span className="text-accent">AI</span></span>
        </Link>
        <span className="hidden text-xs text-muted lg:inline">{t("tagline")}</span>
        <nav className="ml-auto hidden items-center gap-1 md:flex" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-medium ${active(l.href) ? "bg-primary-soft text-primary" : "text-muted hover:bg-slate-100"}`}>{l.label}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1 md:ml-2" role="group" aria-label="Language">
          {(["en", "bm"] as const).map((l) => (
            <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l}
              className={`min-h-11 min-w-11 rounded-lg px-2 text-sm font-semibold ${lang === l ? "bg-primary text-white" : "text-muted hover:bg-slate-100"}`}>{l.toUpperCase()}</button>
          ))}
        </div>
        <button className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border md:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">{open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</svg>
        </button>
      </div>
      {open && (
        <nav className="border-t border-border bg-white px-4 py-2 md:hidden" aria-label="Mobile">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`flex min-h-12 items-center rounded-lg px-3 text-base font-medium ${active(l.href) ? "bg-primary-soft text-primary" : ""}`}>{l.label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}
