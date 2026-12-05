"use client";
import Sheet from "@/components/Sheet";
import type { Pause } from "@/lib/api";
import { rm } from "@/lib/format";

type Props = { pause: Pause | null; open: boolean; chargedSoFar: string; busy: boolean; onApprove: () => void; onStop: () => void; onClose: () => void };

/** Shown when the next item would go past the approved maximum: the SME decides, nothing runs until they do. */
export default function PauseDialog({ pause, open, chargedSoFar, busy, onApprove, onStop, onClose }: Props) {
  if (!pause) return null;
  const total = pause.completed + pause.remaining_items;
  return (
    <Sheet open={open} onClose={onClose} title="This task needs more than the quoted maximum" modal>
      <div className="space-y-4">
        <p className="text-sm">
          <strong className="num">{pause.completed} of {total}</strong> items are done and kept. The rest needs about{" "}
          <strong className="num">{rm(pause.more_min_sen)} – {rm(pause.more_max_sen)}</strong> more to finish. This happens on about 1 in 50 tasks.
        </p>
        <p className="num rounded-xl bg-slate-50 p-3 text-sm">Charged so far: <strong>{chargedSoFar}</strong></p>
        <p className="text-xs text-muted">Approve holds up to {rm(pause.more_max_sen)} more from your wallet; you pay only for what the remaining items use. Stop keeps the finished items and refunds the rest of the hold. Closing this leaves the task paused; nothing runs until you decide.</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" className="btn-ghost" onClick={onStop} disabled={busy}>Stop and keep {pause.completed} {pause.completed === 1 ? "result" : "results"}</button>
          <button type="button" className="btn-cta" onClick={onApprove} disabled={busy}>{busy ? "…" : `Approve up to ${rm(pause.more_max_sen)} more →`}</button>
        </div>
      </div>
    </Sheet>
  );
}
