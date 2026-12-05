"use client";
import { useState } from "react";
import Sheet from "@/components/Sheet";
import { SimBanner } from "@/components/Badges";
import { api, ApiError } from "@/lib/api";
import { rm } from "@/lib/format";

const OPTIONS = [1000, 2500, 5000];
const METHODS = [["SIM_DUITNOW_QR", "DuitNow QR"], ["SIM_FPX", "FPX Online Banking"], ["SIM_GRABPAY", "GrabPay"], ["SIM_CARD", "Corporate Card"]] as const;

/** Smallest top-up option that covers what's missing (the largest one if none does; the SME can top up again). */
export const suggestedTopup = (needSen: number) => OPTIONS.find((o) => o >= needSen) ?? OPTIONS[OPTIONS.length - 1];

type Props = { open: boolean; serviceSlug: string; needSen: number; onClose: () => void; onPaid: () => void };

/** Wallet top-up so a hire (hold of the quoted max) or an approve-more can go through. Simulated payment. */
export default function TopupModal({ open, serviceSlug, needSen, onClose, onPaid }: Props) {
  const [amount, setAmount] = useState(() => suggestedTopup(needSen));
  const [method, setMethod] = useState<(typeof METHODS)[number][0]>("SIM_DUITNOW_QR");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function pay() {
    setBusy(true); setErr(null);
    try {
      const key = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Math.random());
      await api("/v1/checkout/simulate", { method: "POST", headers: { "Idempotency-Key": key },
        body: JSON.stringify({ service_slug: serviceSlug, plan: "WALLET", topup_sen: amount, method }) });
      onPaid();
    } catch (e) {
      setErr(e instanceof ApiError ? e.message : "Payment simulation failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet open={open} onClose={onClose} title="Top up your wallet" modal>
      <div className="space-y-4">
        <SimBanner />
        <p className="text-sm">Your wallet needs <strong className="num">{rm(needSen)}</strong> more to hold this task&apos;s maximum. You are only charged for what the task uses; the rest comes back to your wallet.</p>
        <fieldset><legend className="mb-2 text-sm font-bold">Top-up amount</legend>
          <div className="grid grid-cols-3 gap-2">{OPTIONS.map((a) => (
            <button key={a} type="button" aria-pressed={amount === a} onClick={() => setAmount(a)}
              className={`num min-h-11 rounded-xl border text-sm font-semibold ${amount === a ? "border-primary bg-primary text-cream-50" : "border-border bg-white"}`}>
              {rm(a, 0)}{a === suggestedTopup(needSen) && <span className="block text-[10px] font-medium opacity-80">suggested</span>}</button>))}</div>
          {amount < needSen && <p className="mt-1 text-xs text-warning">This covers part of it; you can top up again.</p>}
        </fieldset>
        <fieldset><legend className="mb-2 text-sm font-bold">Payment method (simulated)</legend>
          <div className="grid grid-cols-2 gap-2">{METHODS.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={method === k} onClick={() => setMethod(k)}
              className={`min-h-11 rounded-xl border px-2 text-sm font-medium ${method === k ? "border-primary bg-blue-50 text-primary" : "border-border bg-white"}`}>{label}</button>))}</div>
        </fieldset>
        {err && <p role="alert" className="rounded-lg bg-danger-bg p-2 text-sm text-danger">{err}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button className="btn-ghost" onClick={onClose}>Close</button>
          <button className="btn-cta" onClick={pay} disabled={busy}>{busy ? "…" : `Pay ${rm(amount, 0)} (simulated) and continue →`}</button>
        </div>
      </div>
    </Sheet>
  );
}
