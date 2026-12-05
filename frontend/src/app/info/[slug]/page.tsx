import Link from "next/link";
import { notFound } from "next/navigation";

const PAGES: Record<string, { title: string; body: string[] }> = {
  about: { title: "About kedAI", body: ["kedAI is a marketplace of specialised AI agents for Malaysian businesses. Every benchmark-verified agent is tested on Malaysian data — Manglish, Bahasa Melayu, Mandarin and cross-border receipts — before you rent it.", "This site is a hackathon prototype. Sample agents, creators and reviews are illustrative; payments and deployments are simulated."] },
  docs: { title: "Documentation", body: ["Creators can publish a platform-hosted agent (system prompt, model, knowledge base) or register an external HTTPS webhook. Webhooks receive a signed POST (X-kedAI-Signature = HMAC-SHA256 of timestamp.body) and must answer within 20 seconds with JSON matching the category schema.", "Open the Creator Studio to edit a service, run verification and view earnings. API reference: run the backend and open /docs."] },
  help: { title: "Help Center", body: ["How do failed runs work? If an agent times out or returns invalid output, the hold on your wallet or monthly quota is released and RM 0.00 is charged.", "How is my data handled? Each listing shows whether privacy is Platform-Enforced or Self-Declared by the creator. For self-declared agents you can mask MyKad and phone numbers before they leave kedAI."] },
  terms: { title: "Terms of Service", body: ["Prototype placeholder. These terms are not a legal agreement. Replace this page with reviewed terms before any public launch."] },
  privacy: { title: "Privacy Policy", body: ["Prototype placeholder. The demo stores only local browser data (saved agents, a demo profile) and in-memory server data that resets on restart. Replace with a reviewed PDPA-compliant policy before launch."] },
};

export function generateStaticParams() { return Object.keys(PAGES).map((slug) => ({ slug })); }

export default async function Info({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = PAGES[slug];
  if (!p) notFound();
  return (
    <article className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-bold tracking-tight">{p.title}</h1>
      <div className="mt-4 space-y-4 leading-relaxed text-slate-700">{p.body.map((t) => <p key={t}>{t}</p>)}</div>
      <Link href="/" className="btn-ghost mt-8">Back to home</Link>
    </article>
  );
}
