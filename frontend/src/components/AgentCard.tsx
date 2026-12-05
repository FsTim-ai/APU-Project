"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { CATEGORY_BY_ID, MODEL_LABEL, priceLabel, type Agent } from "@/data/agents";

export function AgentAvatar({ agent, size = 44 }: { agent: Agent; size?: number }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-xl text-white shadow-sm" aria-hidden="true"
      style={{ width: size, height: size, background: `linear-gradient(135deg, ${agent.hue[0]}, ${agent.hue[1]})` }}>
      <Icon name={agent.icon} size={Math.round(size * 0.5)} />
    </span>
  );
}

export function Stars({ rating, reviews, compact = false }: { rating: number; reviews?: number; compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1 text-sm" aria-label={`Rated ${rating} out of 5${reviews != null ? ` from ${reviews} reviews` : ""}`}>
      <Icon name="star" size={15} className="fill-amber-400 text-amber-400" />
      <span className="num font-semibold">{rating.toFixed(1)}</span>
      {reviews != null && !compact && <span className="text-muted">({reviews.toLocaleString("en-MY")})</span>}
    </span>
  );
}

export function PriceTag({ agent, size = "md" }: { agent: Agent; size?: "md" | "lg" }) {
  const { main, suffix } = priceLabel(agent);
  const from = agent.model === "subscription" && agent.plans.length > 1 ? "from " : "";
  return (
    <span className="inline-flex items-baseline gap-0.5">
      {from && <span className="mr-1 text-xs text-muted">{from}</span>}
      <span className={`num font-bold ${size === "lg" ? "text-2xl" : "text-base"} ${agent.model === "free" ? "text-tier-a" : ""}`}>{main}</span>
      <span className="text-xs text-muted">{suffix}</span>
    </span>
  );
}

/** Saved-agents are kept in localStorage for the prototype (no account needed). */
export function useSaved(slug: string) {
  const [saved, setSaved] = useState(false);
  useEffect(() => { try { setSaved((JSON.parse(localStorage.getItem("kedai-saved") || "[]") as string[]).includes(slug)); } catch {} }, [slug]);
  const toggle = () => {
    try {
      const list = new Set<string>(JSON.parse(localStorage.getItem("kedai-saved") || "[]"));
      list.has(slug) ? list.delete(slug) : list.add(slug);
      localStorage.setItem("kedai-saved", JSON.stringify([...list]));
      setSaved(list.has(slug));
    } catch {}
  };
  return { saved, toggle };
}

export default function AgentCard({ agent }: { agent: Agent }) {
  const cat = CATEGORY_BY_ID[agent.category];
  const { saved, toggle } = useSaved(agent.slug);
  return (
    <article className="card card-hover relative flex h-full flex-col p-5">
      <button onClick={toggle} aria-pressed={saved} aria-label={saved ? `Remove ${agent.name} from saved` : `Save ${agent.name}`}
        className="absolute right-3 top-3 flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-50 hover:text-rose-500">
        <Icon name="heart" size={18} className={saved ? "fill-rose-500 text-rose-500" : ""} />
      </button>
      <div className="flex items-start gap-3 pr-10">
        <AgentAvatar agent={agent} />
        <div className="min-w-0">
          <h3 className="truncate font-bold leading-tight"><Link href={`/agents/${agent.slug}`} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-offset-4">{agent.name}</Link></h3>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-muted">by {agent.creator}{agent.creatorVerified && <Icon name="shield" size={13} className="shrink-0 text-primary" aria-label="Verified creator" />}</p>
        </div>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-slate-700">{agent.tagline}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="pill bg-slate-100 text-slate-700">{cat.short}</span>
        <span className="pill bg-primary-soft text-primary">{MODEL_LABEL[agent.model]}</span>
        {agent.live && <span className="pill bg-tier-a-bg text-tier-a" title="Scored on a hidden Malaysian benchmark">✓ Benchmark verified</span>}
      </div>
      <ul className="mt-3 space-y-1 text-xs text-slate-600">
        {agent.capabilities.slice(0, 3).map((c) => <li key={c} className="flex items-start gap-1.5"><Icon name="check" size={13} className="mt-0.5 shrink-0 text-tier-a" />{c}</li>)}
      </ul>
      <div className="mt-3 flex flex-wrap gap-1">
        {agent.integrations.slice(0, 3).map((i) => <span key={i} className="rounded-md border border-border px-1.5 py-0.5 text-[11px] text-muted">{i}</span>)}
        {agent.integrations.length > 3 && <span className="px-1 text-[11px] text-muted">+{agent.integrations.length - 3}</span>}
      </div>
      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <div><Stars rating={agent.rating} reviews={agent.reviews} /><div className="mt-0.5"><PriceTag agent={agent} /></div></div>
        <span className="btn-primary relative z-10 pointer-events-none">View Agent</span>
      </div>
    </article>
  );
}
