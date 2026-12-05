import { AGENTS, CATEGORY_BY_ID, priceValue, type Agent } from "@/data/agents";

export type Filters = {
  q: string; category: string; price: "" | "free" | "paid"; maxPrice: number; rating: number; integration: string; collection: string;
  sort: "popular" | "rating" | "price" | "newest";
};

export const DEFAULT_FILTERS: Filters = { q: "", category: "", price: "", maxPrice: 0, rating: 0, integration: "", collection: "", sort: "popular" };

const STOP = new Set(["a", "an", "the", "for", "to", "and", "or", "my", "your", "of", "in", "on", "with", "i", "me", "need", "want", "find", "agent", "ai", "next", "task", "tasks", "help", "faster", "automate", "automatic", "automatically", "generate", "build", "analyze", "analyse"]);
// light synonym expansion so "analyze business finances" still finds finance agents
const SYN: Record<string, string[]> = {
  finances: ["finance", "financial", "cash", "expenses", "accounting", "invoice", "receipt"], finance: ["financial", "cash", "expenses", "accounting"],
  marketing: ["campaign", "social", "content", "posts"], content: ["posts", "copy", "captions"], software: ["code", "bugs", "review", "development"],
  customer: ["support", "tickets", "replies"], support: ["tickets", "helpdesk", "replies"], hiring: ["resume", "recruitment"], sales: ["leads", "pipeline"],
};

export function parseParams(sp: URLSearchParams): Filters {
  const sort = sp.get("sort");
  return {
    q: sp.get("q") ?? "", category: sp.get("category") ?? "", price: (["free", "paid"].includes(sp.get("price") ?? "") ? sp.get("price") : "") as Filters["price"],
    maxPrice: Number(sp.get("maxPrice")) || 0, rating: Number(sp.get("rating")) || 0, integration: sp.get("integration") ?? "", collection: sp.get("collection") ?? "",
    sort: (["popular", "rating", "price", "newest"].includes(sort ?? "") ? sort : "popular") as Filters["sort"],
  };
}

export function toParams(f: Filters): string {
  const p = new URLSearchParams();
  (Object.keys(f) as (keyof Filters)[]).forEach((k) => { if (f[k] !== DEFAULT_FILTERS[k]) p.set(k, String(f[k])); });
  return p.toString();
}

const haystack = (a: Agent) => [a.name, a.tagline, a.problem, a.creator, CATEGORY_BY_ID[a.category].name, ...a.capabilities, ...a.integrations].join(" ").toLowerCase();

function score(a: Agent, tokens: string[]): number {
  if (!tokens.length) return 1;
  const h = haystack(a);
  return tokens.reduce((s, t) => s + (h.includes(t) ? 2 : (SYN[t] ?? []).some((x) => h.includes(x)) ? 1 : 0), 0);
}

export function searchAgents(f: Filters): Agent[] {
  const tokens = f.q.toLowerCase().split(/[^a-z0-9一-鿿]+/).filter((t) => t && !STOP.has(t));
  const scored = AGENTS.map((a) => ({ a, s: score(a, tokens) })).filter(({ a, s }) => {
    if (tokens.length && s === 0) return false;
    if (f.category && a.category !== f.category) return false;
    if (f.price === "free" && a.model !== "free") return false;
    if (f.price === "paid" && a.model === "free") return false;
    if (f.maxPrice && priceValue(a) > f.maxPrice) return false;
    if (f.rating && a.rating < f.rating) return false;
    if (f.integration && !a.integrations.includes(f.integration)) return false;
    if (f.collection && !a.collections.includes(f.collection as Agent["collections"][number])) return false;
    return true;
  });
  scored.sort((x, y) => {
    if (tokens.length && y.s !== x.s) return y.s - x.s;
    switch (f.sort) {
      case "rating": return y.a.rating - x.a.rating || y.a.reviews - x.a.reviews;
      case "price": return priceValue(x.a) - priceValue(y.a);
      case "newest": return y.a.createdAt.localeCompare(x.a.createdAt);
      default: return y.a.installs - x.a.installs;
    }
  });
  return scored.map((x) => x.a);
}
