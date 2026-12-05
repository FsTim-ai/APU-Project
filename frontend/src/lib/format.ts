export const rm = (sen: number | null | undefined, digits = 2) =>
  sen == null ? "—" : `RM ${(sen / 100).toLocaleString("en-MY", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;

/** Likely price of one typical item (per-task pricing): "~RM 0.18 / item". */
export const perItem = (sen: number | null | undefined) => (sen == null ? "Not yet measured" : `~${rm(sen)} / item`);

export const ms = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1)}s` : `${n}ms`);

export const TIER_LABEL: Record<string, string> = { TIER_A: "Tier A", TIER_B: "Tier B", TIER_C: "Tier C" };
export const LANG_LABEL: Record<string, string> = { BM: "BM", EN: "EN", ZH: "中文", MANGLISH: "Manglish", MYR: "MYR", SGD: "SGD", CNY: "RMB" };
