import { TIER_LABEL } from "@/lib/format";
import type { Service, Version } from "@/lib/api";

export function TierBadge({ tier, score, status }: { tier: string | null; score?: number; status?: string }) {
  if (status === "UNVERIFIED_RETEST_REQUIRED") return <span className="pill bg-danger-bg text-danger">Re-test Required</span>;
  if (status === "BENCHMARKING") return <span className="pill bg-primary-soft text-primary">Benchmarking…</span>;
  if (status === "REJECTED_LOW_SCORE") return <span className="pill bg-danger-bg text-danger">Rejected</span>;
  const cls = tier === "TIER_A" ? "bg-tier-a-bg text-tier-a" : tier === "TIER_B" ? "bg-primary-soft text-primary" : "bg-danger-bg text-danger";
  return <span className={`pill ${cls}`}>{tier ? TIER_LABEL[tier] : "—"}{score != null && <span className="num"> · {Math.round(score)}%</span>}</span>;
}

export function PrivacyBadge({ v }: { v: Version }) {
  const hosted = v.privacy.enforcement === "PLATFORM_ENFORCED";
  return <span className={`pill ${hosted ? "bg-primary-soft text-primary" : "bg-warning-bg text-warning"}`}>{hosted ? "Platform-Enforced" : "Self-Declared"}</span>;
}

const SRC: Record<string, [string, string]> = {
  OFFICIAL_RAG: ["Official Corpus (RAG cited)", "bg-tier-a-bg text-tier-a"],
  MERCHANT_RAG: ["Merchant KB (RAG cited)", "bg-tier-a-bg text-tier-a"],
  UNCITED: ["Uncited Generative", "bg-danger-bg text-danger"],
};
export function SourceBadge({ s, faith }: { s: Service; faith?: number }) {
  const [label, cls] = SRC[s.source_badge] ?? SRC.UNCITED;
  return <span className={`pill ${cls}`}>{label}{s.source_badge !== "UNCITED" && faith != null && <span className="num"> · {Math.round(faith)}%</span>}</span>;
}

export function SellerBadge({ badge }: { badge: string }) {
  if (badge === "SSM_VERIFIED") return <span className="pill bg-tier-a-bg text-tier-a">✓ SSM Verified</span>;
  if (badge === "INDIE_KYC_VERIFIED") return <span className="pill bg-primary-soft text-primary">✓ KYC Verified</span>;
  return <span className="pill bg-slate-100 text-muted">Unverified</span>;
}

export const SimBanner = ({ text = "SIMULATION — DEMO ENVIRONMENT · NO REAL BANK TRANSACTION" }: { text?: string }) => (
  <div role="note" className="rounded-lg border border-dashed border-warning bg-warning-bg px-3 py-2 text-center text-xs font-bold tracking-wide text-warning">{text}</div>
);
