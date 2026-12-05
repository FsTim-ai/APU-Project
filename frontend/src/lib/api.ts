// Use the same host the page was opened from (so phones/tablets on the LAN reach the PC's backend).
// Set NEXT_PUBLIC_API_URL to override (e.g. in production).
export const API_URL: string =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" ? `${window.location.protocol}//${window.location.hostname}:8000` : "http://localhost:8000");

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function api<T>(path: string, init: RequestInit & { seller?: string } = {}): Promise<T> {
  const { seller, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...rest, cache: "no-store",
      headers: { "Content-Type": "application/json", ...(seller ? { "X-Demo-Seller": seller } : {}), ...(headers as Record<string, string>) },
    });
  } catch {
    throw new ApiError(0, "Cannot reach the kedAI API. Is the backend running on " + API_URL + "?");
  }
  if (!res.ok) {
    let detail = res.statusText;
    try { const j = await res.json(); detail = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail); } catch {}
    throw new ApiError(res.status, detail);
  }
  return res.json();
}

export type StreamEvent = Record<string, any> & { type: string };

/** POST + Server-Sent Events over fetch (EventSource cannot POST). */
export async function streamCompare(body: unknown, onEvent: (e: StreamEvent) => void, signal?: AbortSignal) {
  const res = await fetch(`${API_URL}/v1/sandbox/compare/stream`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal,
  });
  if (!res.ok || !res.body) {
    let detail = res.statusText;
    try { detail = (await res.json()).detail ?? detail; } catch {}
    throw new ApiError(res.status, typeof detail === "string" ? detail : JSON.stringify(detail));
  }
  const reader = res.body.getReader();
  const dec = new TextDecoder();
  let buf = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i: number;
    while ((i = buf.indexOf("\n\n")) >= 0) {
      const chunk = buf.slice(0, i); buf = buf.slice(i + 2);
      const line = chunk.split("\n").find((l) => l.startsWith("data: "));
      if (line) onEvent(JSON.parse(line.slice(6)));
    }
  }
}

// ---- shared types
export type Scorecard = {
  composite_score: number; total_cases: number; passed_cases: number; schema_field_score: number; rubric_judge_score: number;
  citation_faithfulness_score: number; language_breakdown: Record<string, number>; cases_by_language: Record<string, number>;
  latency_p50_ms: number; latency_p95_ms: number; error_rate_pct: number; judge_provider_used: string; completed_at: string;
};
export type Version = {
  id: string; version_number: number; config_hash: string; status: string; tier: string | null; created_at: string;
  privacy: { enforcement: string; app_storage_region: string; inference_provider_region: string; zero_data_retention: boolean; no_model_training: boolean };
  scorecard: Scorecard | null;
};
export type Service = {
  slug: string; name: string; tagline: string; category: string; execution_mode: "HOSTED" | "WEBHOOK";
  price_per_run_sen: number; monthly_plan_price_sen: number | null; monthly_plan_quota: number | null; source_badge: string;
  seller: { id: string; name: string; badge: string }; verified_version: Version | null; latest_version: Version | null;
  pii_shield_recommended: boolean; trailing_success_rate: number;
};
export type Category = {
  slug: string; title_en: string; title_bm: string; description_en: string; supported_languages: string[];
  disclaimer: string | null; service_count: number; from_price_sen: number;
};
export type Sample = { id: string; title: string; language_tag: string; text: string; hint: string };
