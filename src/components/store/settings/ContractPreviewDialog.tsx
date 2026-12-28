"use client";

import {useEffect, useRef} from "react";
import {X} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";

/** Large view of a signed PDF. */
export function ContractPreviewDialog({url, fileName, onClose}: {url: string; fileName: string; onClose: () => void}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    return () => {
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 p-3 sm:p-6" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="contract-preview-title" onClick={(event) => event.stopPropagation()} className="flex h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <h2 id="contract-preview-title" className="truncate font-semibold text-slate-900">{fileName}</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close agreement" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 ${focusRing}`}><X aria-hidden="true" className="h-5 w-5" /></button>
        </header>
        <iframe title={`Preview ${fileName}`} src={url} className="min-h-0 flex-1 bg-slate-100" />
      </section>
    </div>
  );
}
