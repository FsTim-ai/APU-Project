"use client";
import Sheet from "./Sheet";
import { PrivacyBadge, TierBadge } from "./Badges";
import { ms } from "@/lib/format";
import { type Service } from "@/lib/api";
import { LANG_LABEL } from "@/lib/format";

const TAG_LABEL: Record<string, string> = { BILINGUAL: "Bilingual text", SST: "SST lines", THERMAL: "Faded thermal print", SG_DELIVERY: "SG delivery", QTY_CHANGE: "Quantity change" };

const Row = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-4 border-b border-border py-2 text-sm"><dt className="text-muted">{k}</dt><dd className="num text-right font-medium">{v}</dd></div>
);

export default function EvidenceDrawer({ service, onClose }: { service: Service | null; onClose: () => void }) {
  const v = service?.verified_version;
  const sc = v?.scorecard;
  return (
    <Sheet open={!!service} onClose={onClose} title={service ? `Evidence — ${service.name}` : ""}>
      {service && v && sc && (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2"><TierBadge tier={v.tier} score={sc.composite_score} status={v.status} /><PrivacyBadge v={v} /></div>
          <dl>
            <Row k="Version" v={`v${v.version_number} · ${v.config_hash}`} />
            <Row k="Benchmarked" v={new Date(sc.completed_at).toLocaleString("en-MY")} />
            <Row k="Hidden Malaysian cases" v={`${sc.passed_cases}/${sc.total_cases} passed`} />
            <Row k="Field accuracy" v={`${sc.schema_field_score}%`} />
            <Row k="Rubric judge" v={`${sc.rubric_judge_score}%`} />
            <Row k="Citation faithfulness" v={sc.citation_faithfulness_score ? `${sc.citation_faithfulness_score}%` : "No citations"} />
            <Row k="Latency p50 / p95" v={`${ms(sc.latency_p50_ms)} / ${ms(sc.latency_p95_ms)}`} />
            <Row k="Failure rate" v={`${sc.error_rate_pct}%`} />
          </dl>
          <section>
            <h3 className="mb-2 text-sm font-bold">Accuracy per segment</h3>
            <p className="mb-2 text-xs text-muted">Your quote weights these by how much of your batch falls in each segment.</p>
            <ul className="space-y-2">
              {Object.entries(sc.language_breakdown).map(([k, val]) => (
                <li key={k} className="text-sm">
                  <div className="mb-1 flex justify-between"><span>{LANG_LABEL[k] ?? k} <span className="text-muted">(n={sc.cases_by_language[k]})</span></span><span className="num font-semibold">{val}%</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-primary" style={{ width: `${val}%` }} /></div>
                </li>
              ))}
            </ul>
          </section>
          {sc.tag_breakdown && Object.keys(sc.tag_breakdown).length > 0 && <section>
            <h3 className="mb-2 text-sm font-bold">Accuracy on harder cases</h3>
            <ul className="flex flex-wrap gap-1.5">
              {Object.entries(sc.tag_breakdown).map(([k, val]) => <li key={k} className="pill num bg-slate-100 text-foreground">{TAG_LABEL[k] ?? k} {val}%</li>)}
            </ul>
          </section>}
          <section>
            <h3 className="mb-2 text-sm font-bold">PDPA disclosure</h3>
            <dl>
              <Row k="App & DB storage" v={v.privacy.app_storage_region} />
              <Row k="AI inference" v={v.privacy.inference_provider_region} />
              <Row k="Zero data retention" v={v.privacy.zero_data_retention ? "Yes" : "Not guaranteed"} />
              <Row k="No model training" v={v.privacy.no_model_training ? "Yes" : "No"} />
            </dl>
          </section>
          <p className="text-xs text-muted">Scores come from kedAI&apos;s hidden test set. Inputs and answers are never shown to sellers. Judge: {sc.judge_provider_used}.</p>
        </div>
      )}
    </Sheet>
  );
}
