"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Sheet from "./Sheet";
import { SimBanner } from "./Badges";
import { api, ApiError, type Service } from "@/lib/api";
import { rm } from "@/lib/format";
import { useLang } from "@/lib/i18n";

const METHODS = [["SIM_DUITNOW_QR", "DuitNow QR"], ["SIM_FPX", "FPX Online Banking"], ["SIM_GRABPAY", "GrabPay"], ["SIM_CARD", "Corporate Card"]] as const;
const BANKS = ["Select your bank", "Maybank", "CIMB Bank", "Public Bank", "RHB Bank", "Hong Leong Bank", "AmBank", "Bank Islam", "Bank Rakyat"];

export default function CheckoutModal({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const { t } = useLang();
  const router = useRouter();
  const [plan, setPlan] = useState<"MONTHLY" | "WALLET">("MONTHLY");
  const [topup, setTopup] = useState(2500);
  const [method, setMethod] = useState<(typeof METHODS)[number][0]>("SIM_DUITNOW_QR");
  const [bank, setBank] = useState(BANKS[0]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [key] = useState(() => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Math.random())));
  if (!service) return <Sheet open={false} onClose={onClose} title="" children={null} />;

  const hasMonthly = !!service.monthly_plan_price_sen;
  const eff = hasMonthly ? plan : "WALLET";
  const gross = eff === "MONTHLY" ? service.monthly_plan_price_sen! : topup;
  const devPct = service.execution_mode === "WEBHOOK" ? 85 : 70;

  async function pay() {
    if (method === "SIM_FPX" && bank === BANKS[0]) { setErr("Please pick a bank (simulated)."); return; }
    setBusy(true); setErr(null);
    try {
      await api("/v1/checkout/simulate", { method: "POST", headers: { "Idempotency-Key": key }, body: JSON.stringify({ service_slug: service!.slug, plan: eff, topup_sen: eff === "WALLET" ? topup : undefined, method }) });
      router.push(`/workspace?service=${service!.slug}&paid=1`);
    } catch (e) { setErr(e instanceof ApiError ? e.message : "Payment simulation failed"); setBusy(false); }
  }

  return (
    <Sheet open onClose={onClose} title={`${t("rent")}: ${service.name}`} modal>
      <div className="space-y-4">
        <SimBanner />
        <fieldset><legend className="mb-2 text-sm font-bold">{t("yourPlan")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {hasMonthly && <label className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-3 ${eff === "MONTHLY" ? "border-primary bg-blue-50" : "border-border"}`}>
              <input type="radio" name="plan" className="mt-1 h-4 w-4 accent-blue-600" checked={eff === "MONTHLY"} onChange={() => setPlan("MONTHLY")} />
              <span><span className="block text-sm font-semibold">Monthly Organisation Plan</span><span className="num block text-sm">{rm(service.monthly_plan_price_sen)}/month</span><span className="block text-xs text-muted">{service.monthly_plan_quota} team runs · failed runs refund quota</span></span></label>}
            <label className={`flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border p-3 ${eff === "WALLET" ? "border-primary bg-blue-50" : "border-border"}`}>
              <input type="radio" name="plan" className="mt-1 h-4 w-4 accent-blue-600" checked={eff === "WALLET"} onChange={() => setPlan("WALLET")} />
              <span><span className="block text-sm font-semibold">Pay-Per-Use Wallet</span><span className="num block text-sm">{rm(service.price_per_run_sen)} / valid run</span>
                {eff === "WALLET" && <span className="mt-1 flex gap-1">{[1000, 2500, 5000].map((a) => <button key={a} type="button" onClick={() => setTopup(a)} className={`num min-h-9 rounded-lg border px-2 text-xs font-semibold ${topup === a ? "border-primary bg-primary text-white" : "border-border bg-white"}`}>{rm(a, 0)}</button>)}</span>}</span></label>
          </div>
          <p className="mt-2 text-xs text-tier-a">✓ {t("chargeFree")}</p>
        </fieldset>
        <fieldset><legend className="mb-2 text-sm font-bold">{t("payMethod")}</legend>
          <div className="grid grid-cols-2 gap-2">{METHODS.map(([k, label]) => (
            <button key={k} type="button" onClick={() => setMethod(k)} aria-pressed={method === k} className={`min-h-11 rounded-xl border px-2 text-sm font-medium ${method === k ? "border-primary bg-blue-50 text-primary" : "border-border bg-white"}`}>{label}</button>))}</div>
          {method === "SIM_FPX" && <select className="input mt-2" value={bank} onChange={(e) => setBank(e.target.value)} aria-label="Bank">{BANKS.map((b) => <option key={b}>{b}</option>)}</select>}
          {method === "SIM_DUITNOW_QR" && <div className="mx-auto mt-3 grid h-28 w-28 grid-cols-7 grid-rows-7 gap-0.5 rounded-lg border border-border p-2" aria-label="Simulated QR code">{Array.from({ length: 49 }, (_, i) => <span key={i} className={(i * 7 + (i % 5)) % 3 === 0 || [0, 1, 7, 6, 5, 13, 42, 43, 35, 48, 47, 41].includes(i) ? "bg-slate-800" : "bg-slate-100"} />)}</div>}
        </fieldset>
        <div className="num rounded-xl bg-slate-50 p-3 text-sm"><div className="flex justify-between"><span>Total (simulated)</span><strong>{rm(gross)}</strong></div>
          <div className="flex justify-between text-muted"><span>Developer payout (~{devPct}%)</span><span>{rm(Math.round((gross * devPct) / 100))}</span></div></div>
        {err && <p role="alert" className="rounded-lg bg-danger-bg p-2 text-sm text-danger">{err}</p>}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button className="btn-ghost" onClick={onClose}>{t("close")}</button><button className="btn-cta" onClick={pay} disabled={busy}>{busy ? "…" : `${t("pay")} →`}</button></div>
      </div>
    </Sheet>
  );
}
