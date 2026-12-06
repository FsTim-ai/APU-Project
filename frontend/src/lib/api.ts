// Use the same host the page was opened from (so phones/tablets on the LAN reach the PC's backend).
// Set NEXT_PUBLIC_API_URL to override (e.g. in production).
export const API_URL: string =
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== "undefined" ? `${window.location.protocol}//${window.location.hostname}:8000` : "http://localhost:8000");

export class ApiError extends Error {
  constructor(public status: number, message: string, public data: Record<string, unknown> = {}) { super(message); }
}

async function errorFrom(res: Response): Promise<ApiError> {
  let detail = res.statusText;
  let data: Record<string, unknown> = {};
  try {
    data = await res.json();
    detail = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
  } catch {}
  return new ApiError(res.status, detail, data);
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
  if (!res.ok) throw await errorFrom(res);
  return res.json();
}

export type StreamEvent = Record<string, any> & { type: string };

/** Read a `data: {...}\n\n` event stream, calling onEvent for each event. */
async function readSse<E>(res: Response, onEvent: (e: E) => void): Promise<void> {
  if (!res.ok || !res.body) throw await errorFrom(res);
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
      if (line) onEvent(JSON.parse(line.slice(6)) as E);
    }
  }
}

/** POST + Server-Sent Events over fetch (EventSource cannot POST). */
export async function streamCompare(body: unknown, onEvent: (e: StreamEvent) => void, signal?: AbortSignal) {
  const res = await fetch(`${API_URL}/v1/sandbox/compare/stream`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal,
  });
  await readSse(res, onEvent);
}

// ---- form-first tasks (quote → hire → run). Prices arrive pre-formatted in `display`; never format them here.
export type Priority = "QUALITY" | "BALANCED" | "PRICE";
export type TaskQuoteIn = {
  /** Omit to let the backend pick the category from job_title + items. */
  category_slug?: string; job_title?: string; items?: string[]; items_text?: string; details?: Record<string, string | boolean>;
  priority?: Priority; privacy_strict?: boolean; budget_sen?: number | null;
};
export type PriceRange = { min: string; likely: string; max: string };
export type Estimate = {
  min_tokens: number; likely_tokens: number; max_tokens: number; min_sen: number; likely_sen: number; max_sen: number;
  per_item_likely_tokens: number[]; basis: string; display: PriceRange;
};
export type Match = {
  slug: string; name: string; seller_id: string; version_id: string; tier: string; privacy_tier: "PLATFORM_ENFORCED" | "SELF_DECLARED";
  expected_accuracy: number | null; unknown_share: number; quote: Estimate; score: number; is_top: boolean;
  reason: { en: string; bm: string; zh: string }; evidence: string[]; segment_scores: Record<string, number>;
};
export type Exclusion = { slug: string; name: string; reason_code: "PRIVACY" | "OVER_BUDGET" | "UNTESTED_SEGMENT"; reason_en: string };
export type CoverageGap = { segment: string; share: number };
export type TaskProfile = {
  n_items: number; segment_share: Record<string, number>; tag_counts: Record<string, number>;
  item_input_tokens: number[]; total_input_tokens: number;
};
export type Baseline = { name: string; status: string; tool: string; scorecard: { composite_score: number; passed_cases: number; total_cases: number } | null };
export type Quote = {
  quote_id: string; expires_at: string; category_slug: string; job_title: string; task_profile: TaskProfile; matches: Match[]; excluded: Exclusion[];
  coverage_gaps: CoverageGap[]; baseline: Baseline;
};
export type TaskStatus = "HELD" | "RUNNING" | "PAUSED" | "COMPLETED" | "STOPPED_PARTIAL";
export type TaskResult = { index: number; status: string; output: Record<string, any> | null; tokens: number; error: string | null };
export type Pause = { completed: number; remaining_items: number; more_min_sen: number; more_max_sen: number };
export type Task = {
  id: string; quote_id: string; service_slug: string; category_slug: string; version_id: string; items: string[];
  status: TaskStatus; approved_sen: number; approved_tokens: number; used_tokens: number; charged_sen: number;
  refunded_sen: number; results: TaskResult[]; next_index: number; force_overrun: boolean; pause: Pause | null;
  display: { approved: string; charged: string; refunded: string };
};
export type TaskEvent =
  | { type: "item_started"; index: number }
  | { type: "item_done"; index: number; output: Record<string, any>; tokens: number; charged_sen_so_far: number }
  | { type: "item_failed"; index: number; error_code: string }
  | ({ type: "paused"; display: { more_min: string; more_max: string; charged_so_far: string } } & Pause)
  | { type: "completed"; charged_sen: number; refunded_sen: number; display: { charged: string; refunded: string } };

const post = (body?: unknown): RequestInit => ({ method: "POST", body: body === undefined ? undefined : JSON.stringify(body) });

export const createQuote = (body: TaskQuoteIn) => api<Quote>("/v1/tasks/quote", post(body));

/** Which AI freelancers can do the job described (category_slug null + message when none). */
export type JobRoute = { category_slug: string | null; title_en?: string; title_bm?: string; service_count?: number; message: string | null };
export const routeJob = (jobTitle: string, items: string[], signal?: AbortSignal) =>
  api<JobRoute>("/v1/tasks/route", { ...post({ job_title: jobTitle, items }), signal });

/** Holds the quoted max. Throws ApiError(402) with data.need_sen when the wallet is short. */
export const createTask = (quoteId: string, serviceSlug: string, forceOverrun = false) =>
  api<{ task_id: string; held_sen: number; status: TaskStatus }>("/v1/tasks", post({ quote_id: quoteId, service_slug: serviceSlug, force_overrun: forceOverrun }));

export const getTask = (id: string) => api<Task>(`/v1/tasks/${id}`);
export const approveMore = (id: string) => api<{ approved_sen: number; status: TaskStatus }>(`/v1/tasks/${id}/approve-more`, post());
export const stopTask = (id: string) => api<{ status: TaskStatus; charged_sen: number; refunded_sen: number }>(`/v1/tasks/${id}/stop`, post());
export const exportUrl = (id: string, format: "csv" | "json") => `${API_URL}/v1/tasks/${id}/export?format=${format}`;

export async function streamTaskRun(id: string, onEvent: (e: TaskEvent) => void, signal?: AbortSignal): Promise<void> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/v1/tasks/${id}/run/stream`, { method: "POST", signal });
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    throw new ApiError(0, "Cannot reach the kedAI API. Is the backend running on " + API_URL + "?");
  }
  await readSse(res, onEvent);
}

// ---- shared types
export type Scorecard = {
  composite_score: number; total_cases: number; passed_cases: number; schema_field_score: number; rubric_judge_score: number;
  citation_faithfulness_score: number; language_breakdown: Record<string, number>; cases_by_language: Record<string, number>;
  tag_breakdown?: Record<string, number>;
  latency_p50_ms: number; latency_p95_ms: number; error_rate_pct: number; judge_provider_used: string; completed_at: string;
};
export type Version = {
  id: string; version_number: number; config_hash: string; status: string; tier: string | null; created_at: string;
  privacy: { enforcement: string; app_storage_region: string; inference_provider_region: string; zero_data_retention: boolean; no_model_training: boolean };
  scorecard: Scorecard | null;
};
export type Service = {
  slug: string; name: string; tagline: string; category: string; execution_mode: "HOSTED" | "WEBHOOK";
  job_unit: string; rate_sen_per_1k: number; item_likely_sen: number | null; source_badge: string;
  seller: { id: string; name: string; badge: string }; verified_version: Version | null; latest_version: Version | null;
  pii_shield_recommended: boolean; trailing_success_rate: number;
};
export type Category = {
  slug: string; title_en: string; title_bm: string; description_en: string; supported_languages: string[];
  disclaimer: string | null; service_count: number; from_item_sen: number | null;
};
export type Sample = { id: string; title: string; language_tag: string; text: string; hint: string };

export type SampleBatchKind = "rmb" | "myr" | "chats";
export const getSampleBatch = (kind: SampleBatchKind) =>
  api<{ kind: SampleBatchKind; category_slug: string; job_title: string; items: string[] }>(`/v1/tasks/sample-batch?kind=${kind}`);

/** What the job form hands to the matches page (sessionStorage["kedai.quote"]). */
export type StoredQuote = { request: TaskQuoteIn; quote: Quote };
export const QUOTE_KEY = "kedai.quote";
export function loadStoredQuote(): StoredQuote | null {
  if (typeof window === "undefined") return null;
  try { return JSON.parse(sessionStorage.getItem(QUOTE_KEY) ?? "null"); } catch { return null; }
}
export function saveStoredQuote(v: StoredQuote): void {
  sessionStorage.setItem(QUOTE_KEY, JSON.stringify(v));
}

/** Same rule as the backend: items are separated by lines containing only `---`; blank items are dropped. */
export function splitItems(text: string): string[] {
  return text.split(/\r?\n/).reduce<string[][]>((blocks, line) => {
    if (line.trim() === "---") return [...blocks, []];
    const last = blocks[blocks.length - 1];
    return [...blocks.slice(0, -1), [...last, line]];
  }, [[]]).map((b) => b.join("\n").trim()).filter(Boolean);
}
