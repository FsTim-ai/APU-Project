"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { useLang } from "@/lib/i18n";

const NAV = [
  { href: "/hire", label: "Hire for a job" },
  { href: "/match", label: "Smart Match" },
  { href: "/workspace", label: "My tasks" },
  { href: "/agents", label: "Explore Agents" },
  { href: "/developer", label: "Creator Studio" },
];
const MORE = [{ href: "/#categories", label: "Categories" }, { href: "/pricing", label: "Pricing" }];

export default function SiteHeader() {
  const { lang, setLang } = useLang();
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  const active = (h: string) => (h.startsWith("/agents") ? path.startsWith("/agents") && !h.includes("?") : h === "/hire" ? path.startsWith("/hire") : !h.includes("#") && !h.includes("?") && path === h);
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="mr-2 flex items-center gap-2 font-bold" aria-label="kedAI home">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="7" fill="url(#lg)" /><path d="M8 7v10M8 12l6-5M8 12l6 5" stroke="#fff" strokeWidth="2" strokeLinecap="round" /><defs><linearGradient id="lg" x1="0" y1="0" x2="24" y2="24"><stop stopColor="#14213d" /><stop offset="1" stopColor="#2a3d68" /></linearGradient></defs></svg>
          <span className="text-lg tracking-tight">ked<span className="text-gradient" style={{ backgroundImage: "linear-gradient(90deg,#a35f12,#d9a441)" }}>AI</span></span>
        </Link>
        <nav className="hidden items-center md:flex" aria-label="Main">
          {NAV.map((l) => (
            <Link key={l.label} href={l.href} aria-current={active(l.href) ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors ${active(l.href) ? "text-primary" : "text-slate-600 hover:text-foreground"}`}>{l.label}</Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <Link href="/agents?focus=1" aria-label="Search agents" className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"><Icon name="search" /></Link>
          <div className="hidden items-center sm:flex" role="group" aria-label="Language">
            {(["en", "bm"] as const).map((l) => (
              <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} className={`min-h-11 min-w-10 rounded-lg px-2 text-xs font-semibold ${lang === l ? "text-primary" : "text-slate-500 hover:bg-slate-100"}`}>{l.toUpperCase()}</button>
            ))}
          </div>
          <Link href="/signin" className="hidden min-h-11 items-center rounded-lg px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 xl:flex">Sign In</Link>
          <Link href="/hire" className="btn-primary hidden lg:inline-flex">Start a job</Link>
          <button className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-border md:hidden" aria-label="Menu" aria-expanded={open} aria-controls="mobile-nav" onClick={() => setOpen((o) => !o)}>
            <Icon name={open ? "x" : "menu"} />
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-border bg-white px-4 pb-4 pt-2 md:hidden" aria-label="Mobile">
          {[...NAV, ...MORE].map((l) => <Link key={l.label} href={l.href} className="flex min-h-12 items-center rounded-lg px-3 text-base font-medium hover:bg-slate-50">{l.label}</Link>)}
          <div className="mt-2 grid grid-cols-2 gap-2"><Link href="/signin" className="btn-ghost">Sign In</Link><Link href="/hire" className="btn-primary">Start a job</Link></div>
          <div className="mt-3 flex items-center gap-2 text-sm text-muted" role="group" aria-label="Language">Language:
            {(["en", "bm"] as const).map((l) => <button key={l} onClick={() => setLang(l)} aria-pressed={lang === l} className={`min-h-11 min-w-11 rounded-lg px-2 font-semibold ${lang === l ? "bg-primary text-white" : "border border-border"}`}>{l.toUpperCase()}</button>)}</div>
        </nav>
      )}
    </header>
  );
}
