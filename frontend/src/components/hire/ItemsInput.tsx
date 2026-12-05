"use client";
import { useState } from "react";
import { getSampleBatch, splitItems, ApiError, type SampleBatchKind } from "@/lib/api";

export const MAX_ITEMS = 50;
export const MAX_CHARS = 2000;
const RECEIPTS = "myinvois-receipt-extraction";

interface ItemsInputProps {
  category: string;
  value: string;
  onChange: (text: string) => void;
  samples: string[];
}

const join = (items: string[]) => items.join("\n---\n");

/** Paste box (items separated by `---` lines), sample batches and a file picker. */
export default function ItemsInput({ category, value, onChange, samples }: ItemsInputProps) {
  const [note, setNote] = useState<string | null>(null);
  const [mapped, setMapped] = useState(0);
  const items = splitItems(value);
  const tooLong = items.findIndex((t) => t.length > MAX_CHARS);
  const isReceipts = category === RECEIPTS;

  async function loadBatch(kind: SampleBatchKind) {
    try {
      const b = await getSampleBatch(kind);
      onChange(join(b.items));
      setNote(null);
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : "Could not load the sample batch");
    }
  }

  async function readFiles(files: FileList | null) {
    if (!files?.length) return;
    const added: string[] = [];
    let demoMapped = mapped;
    for (const f of Array.from(files)) {
      if (/\.(txt)$/i.test(f.name)) added.push(...splitItems(await f.text()));
      else if (/\.(csv)$/i.test(f.name)) added.push(...(await f.text()).split(/\r?\n/).map((r) => r.trim()).filter(Boolean));
      else if (samples.length) { added.push(samples[demoMapped % samples.length]); demoMapped += 1; }
    }
    setMapped(demoMapped);
    if (demoMapped > mapped) setNote(`Demo: ${demoMapped - mapped} image/PDF file(s) mapped to sample text (no real OCR in this build).`);
    onChange(join([...items, ...added]));
  }

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-end justify-between gap-2">
        <label htmlFor="items" className="text-sm font-bold">{isReceipts ? "Receipts / invoices" : "Customer chats"}</label>
        <span className={`num text-xs font-semibold ${items.length > MAX_ITEMS ? "text-danger" : "text-muted"}`} aria-live="polite">
          {items.length} item{items.length === 1 ? "" : "s"} · max {MAX_ITEMS}
        </span>
      </div>
      <textarea id="items" className="input num min-h-56 resize-y text-xs sm:text-sm" value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={isReceipts ? "Paste receipt text here.\n---\nPut a line with only --- between receipts." : "Paste a customer chat here.\n---\nPut a line with only --- between chats."} />
      <p className="mt-1 text-xs text-muted">Separate items with a line containing only <code className="num">---</code>. Up to {MAX_ITEMS} items, {MAX_CHARS.toLocaleString()} characters each.</p>
      {tooLong >= 0 && <p role="alert" className="mt-1 text-xs font-semibold text-danger">Item {tooLong + 1} is over {MAX_CHARS.toLocaleString()} characters.</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {isReceipts ? <>
          <button type="button" className="btn-ghost min-h-9 text-xs" onClick={() => loadBatch("rmb")}>Load sample batch (10 receipts · RMB-heavy)</button>
          <button type="button" className="btn-ghost min-h-9 text-xs" onClick={() => loadBatch("myr")}>MYR-heavy batch</button>
        </> : <button type="button" className="btn-ghost min-h-9 text-xs" onClick={() => loadBatch("chats")}>Load sample batch (6 chats)</button>}
        <label className="btn-ghost min-h-9 cursor-pointer text-xs">
          Add files (.txt, .csv, image, PDF)
          <input type="file" multiple className="sr-only" accept=".txt,.csv,image/*,application/pdf" onChange={(e) => { readFiles(e.target.files); e.target.value = ""; }} />
        </label>
        {value && <button type="button" className="min-h-9 px-2 text-xs font-medium text-muted underline" onClick={() => { onChange(""); setNote(null); }}>Clear</button>}
      </div>
      {note && <p className="mt-2 rounded-lg bg-warning-bg px-2 py-1 text-xs text-warning">{note}</p>}
    </div>
  );
}
