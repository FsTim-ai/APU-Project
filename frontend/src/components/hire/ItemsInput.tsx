"use client";
import { useState } from "react";
import { splitItems } from "@/lib/api";
import { useLang } from "@/lib/i18n";

export const MAX_ITEMS = 50;
export const MAX_CHARS = 2000;
const REPLIES = "multilingual-customer-replies";

interface ItemsInputProps {
  category: string;
  value: string;
  onChange: (text: string) => void;
  samples: string[];
}

export const joinItems = (items: string[]) => items.join("\n---\n");

/** Paste box (items separated by `---` lines) and a file picker. */
export default function ItemsInput({ category, value, onChange, samples }: ItemsInputProps) {
  const [note, setNote] = useState<string | null>(null);
  const [mapped, setMapped] = useState(0);
  const items = splitItems(value);
  const tooLong = items.findIndex((t) => t.length > MAX_CHARS);
  const isReplies = category === REPLIES;
  const { lang } = useLang();
  const jobLabel = lang === "bm" ? "Detail kerja" : "Job details";
  const jobPlaceholder = lang === "bm"
    ? "Tulis instruksi (prompt) untuk AI yang akan disewa.\nContoh: Ambil tanggal, nama penjual, total dan mata uang dari struk berikut, lalu tandai yang kena SST.\n---\nPisahkan beberapa tugas dengan baris berisi --- saja."
    : "Write the instructions (prompt) for the AI you're hiring.\nExample: Pull the date, seller, total and currency from this receipt and flag SST.\n---\nPut a line with only --- between tasks.";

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
    onChange(joinItems([...items, ...added]));
  }

  return (
    <div>
      <div className="mb-1 flex flex-wrap items-end justify-between gap-2">
        <label htmlFor="items" className="text-sm font-bold">{jobLabel}</label>
        <span className={`num text-xs font-semibold ${items.length > MAX_ITEMS ? "text-danger" : "text-muted"}`} aria-live="polite">
          {items.length} item{items.length === 1 ? "" : "s"} · max {MAX_ITEMS}
        </span>
      </div>
      <textarea id="items" className="input num min-h-56 resize-y text-xs sm:text-sm" value={value} onChange={(e) => onChange(e.target.value)}
        placeholder={isReplies ? "Paste a customer chat here.\n---\nPut a line with only --- between chats." : jobPlaceholder} />
      <p className="mt-1 text-xs text-muted">Separate items with a line containing only <code className="num">---</code>. Up to {MAX_ITEMS} items, {MAX_CHARS.toLocaleString()} characters each.</p>
      {tooLong >= 0 && <p role="alert" className="mt-1 text-xs font-semibold text-danger">Item {tooLong + 1} is over {MAX_CHARS.toLocaleString()} characters.</p>}
      <div className="mt-2 flex flex-wrap gap-2">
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
