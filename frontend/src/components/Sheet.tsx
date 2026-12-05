"use client";
import { useEffect, useRef } from "react";

/** Responsive overlay: bottom sheet on phones, right-hand drawer on tablet/desktop, centred modal when `modal`. */
export default function Sheet({ open, onClose, title, children, modal = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; modal?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey); ref.current?.focus();
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [open, onClose]);
  if (!open) return null;
  const pos = modal ? "md:items-center md:justify-center" : "md:justify-end";
  const box = modal
    ? "md:max-w-lg md:rounded-2xl anim-sheet"
    : "md:h-full md:max-h-none md:w-[28rem] md:rounded-none md:rounded-l-2xl anim-sheet md:anim-slide";
  return (
    <div className={`fixed inset-0 z-50 flex items-end ${pos} bg-slate-900/50`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title}
        className={`flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-xl outline-none ${box}`}>
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <h2 className="text-base font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-slate-100">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div className="safe-bottom flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
}
