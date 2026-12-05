import Link from "next/link";

const COLS = [
  { title: "Marketplace", links: [["Explore Agents", "/agents"], ["Categories", "/#categories"], ["Pricing", "/pricing"], ["Smart Match", "/match"]] },
  { title: "Creators", links: [["Become a Creator", "/developer"], ["Documentation", "/info/docs"], ["Creator Studio", "/developer"]] },
  { title: "Support", links: [["Help Center", "/info/help"], ["About Us", "/info/about"], ["Terms of Service", "/info/terms"], ["Privacy Policy", "/info/privacy"]] },
];
const SOCIAL = [["LinkedIn", "/info/about"], ["X / Twitter", "/info/about"], ["GitHub", "/info/about"]];

export default function SiteFooter() {
  return (
    <footer className="mt-12 border-t border-border bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_repeat(3,1fr)] lg:px-8">
        <div>
          <p className="text-lg font-bold">ked<span className="text-primary">AI</span></p>
          <p className="mt-2 max-w-xs text-sm text-muted">Specialised AI agents for Malaysian businesses — tested on Malaysian data before you rent.</p>
          <ul className="mt-4 flex gap-2">{SOCIAL.map(([n, h]) => <li key={n}><Link href={h} className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 text-xs font-medium text-slate-600 hover:bg-slate-50">{n}</Link></li>)}</ul>
        </div>
        {COLS.map((c) => (
          <nav key={c.title} aria-label={c.title}>
            <h2 className="text-xs font-bold uppercase tracking-wide text-slate-500">{c.title}</h2>
            <ul className="mt-3 space-y-1">{c.links.map(([n, h]) => <li key={n}><Link href={h} className="inline-flex min-h-9 items-center text-sm text-slate-700 hover:text-primary">{n}</Link></li>)}</ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-border px-4 py-4 text-center text-xs text-muted">
        Prototype: catalogue entries other than the six benchmark-verified kedAI services are <strong>sample data</strong>. All payments and deployments are <strong>simulated</strong>. LHDN sample codes are an illustrative seed, not tax advice.
      </div>
    </footer>
  );
}
