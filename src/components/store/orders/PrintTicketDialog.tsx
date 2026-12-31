"use client";

import {File, Printer, ReceiptText, X} from "lucide-react";
import {useEffect, useId, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {useDialogKeys} from "@/hooks/useDialogKeys";
import type {Order} from "@/types/order";
import {TICKET_PAPERS, type TicketPaper} from "@/utils/orderTicket";
import {OrderTicket} from "./OrderTicket";

const PAPERS = {
  "80mm": {label: "Receipt, 80 mm", help: "The usual receipt printer", Icon: ReceiptText},
  "58mm": {label: "Small receipt, 58 mm", help: "Pocket Bluetooth printers", Icon: ReceiptText},
  letter: {label: "Normal paper", help: "Letter, home or office printer", Icon: File},
};

const SAVED_PAPER = "lia:ticket-paper";

/* Reading or saving fails when the browser blocks storage; the usual paper is fine then. */
function savedPaper(): TicketPaper {
  try {
    const saved = window.localStorage.getItem(SAVED_PAPER);
    return TICKET_PAPERS.find((paper) => paper === saved) ?? "80mm";
  } catch {
    return "80mm";
  }
}

function savePaper(paper: TicketPaper) {
  try {
    window.localStorage.setItem(SAVED_PAPER, paper);
  } catch { /* Only this choice is not remembered. */ }
}

/* A receipt is one page, exactly as long as the ticket. */
function pageRule(paper: TicketPaper, height: number): string {
  return paper === "letter" ? "size: letter; margin: 14mm" : `size: ${paper} ${height}mm; margin: 0`;
}

const focusRing = "outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2";

/** Choose the paper, see the ticket, print it. While this is open, only the ticket prints. */
export function PrintTicketDialog({order, onClose}: {order: Order; onClose: () => void}) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const printRef = useRef<HTMLDivElement>(null);
  const [paper, setPaper] = useState(savedPaper);
  const [height, setHeight] = useState(200);
  const [opening, setOpening] = useState(false);
  useDialogKeys(panelRef, onClose);

  /* The page stands still while the browser looks for printers, so say so first. */
  const print = () => {
    setOpening(true);
    requestAnimationFrame(() => setTimeout(() => {
      window.print();
      setOpening(false);
    }));
  };

  useEffect(() => {
    const ticket = printRef.current;
    if (!ticket) return;
    const measure = () => {
      /* Hidden while printing starts in some browsers; keep the last real height. */
      const pixels = ticket.getBoundingClientRect().height;
      if (pixels > 0 && !window.matchMedia("print").matches) setHeight(Math.ceil(pixels * 25.4 / 96) + 2);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(ticket);
    return () => observer.disconnect();
  }, []);

  const choose = (next: TicketPaper) => {
    setPaper(next);
    savePaper(next);
  };

  return createPortal(
    <>
      <style>{`@page { ${pageRule(paper, height)} } @media print { html, body { margin: 0 !important; min-height: 0 !important; height: auto !important; background: #fff !important; } body > *:not([data-print-ticket]) { display: none !important; } }`}</style>

      <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/50 sm:p-6" onClick={onClose}>
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          onClick={(event) => event.stopPropagation()}
          className="flex h-full w-full flex-col overflow-y-auto overscroll-contain bg-white shadow-2xl outline-none sm:h-auto sm:max-h-full sm:max-w-md sm:rounded-3xl lg:h-[770px] lg:flex-row lg:max-w-[820px] lg:overflow-hidden"
        >
          <div className="shrink-0 p-4 pt-[max(1rem,env(safe-area-inset-top))] sm:p-6 lg:w-[342px] lg:overflow-y-auto">
            <div className="flex items-center justify-between gap-3">
              <h2 id={titleId} className="text-xl font-bold text-slate-900">Print ticket</h2>
              <button type="button" onClick={onClose} aria-label="Close" className={`flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-900 lg:hidden ${focusRing}`}>
                <X aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 hidden text-sm text-slate-600 sm:block">Put it in the bag. It has no prices.</p>
            <fieldset className="mt-5">
              <legend className="text-sm font-semibold text-slate-900">Paper</legend>
              <div className="mt-2 space-y-2.5">
                {TICKET_PAPERS.map((option) => {
                  const {label, help, Icon} = PAPERS[option];
                  return (
                    <label key={option} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border-2 border-slate-200 px-3.5 py-2.5 transition-colors has-checked:border-orange-600 has-checked:bg-orange-50 has-focus-visible:ring-2 has-focus-visible:ring-orange-500 has-focus-visible:ring-offset-2">
                      <input type="radio" name="ticket-paper" checked={paper === option} onChange={() => choose(option)} className="h-5 w-5 shrink-0 accent-orange-700 outline-none" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-slate-900">{label}</span>
                        <span className="hidden text-sm text-slate-600 sm:block">{help}</span>
                      </span>
                      <Icon aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-500" />
                    </label>
                  );
                })}
              </div>
            </fieldset>
            <p className="mt-3 text-sm text-slate-600">LIA remembers this on this device.</p>
            <div className="mt-6 hidden gap-2.5 lg:flex">
              <button type="button" onClick={print} disabled={opening} className={`inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-orange-700 text-sm font-semibold text-white transition-colors hover:bg-orange-800 ${focusRing}`}>
                <Printer aria-hidden="true" className="h-4 w-4" /> {opening ? "Opening printer…" : "Print"}
              </button>
              <button type="button" onClick={onClose} className={`h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 ${focusRing}`}>Cancel</button>
            </div>
          </div>

          <div aria-label="Ticket preview" role="region" tabIndex={0} className="flex min-w-0 shrink-0 grow justify-center bg-slate-200 p-4 pb-28 outline-none lg:flex-1 lg:overflow-y-auto lg:p-6">
            {paper === "letter" ? (
              <div className="h-fit min-h-[11in] w-[8.5in] shrink-0 bg-white p-[14mm] [zoom:.42] lg:[zoom:.52]"><OrderTicket order={order} paper={paper} /></div>
            ) : (
              <div className="h-fit shrink-0"><OrderTicket order={order} paper={paper} /></div>
            )}
          </div>

          <div className="sticky bottom-0 -mt-20 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:hidden">
            <button type="button" onClick={print} disabled={opening} className={`flex h-12 w-full items-center justify-center gap-2 rounded-full bg-orange-700/90 font-semibold text-white shadow-lg backdrop-blur-sm ${focusRing}`}>
              <Printer aria-hidden="true" className="h-5 w-5" /> {opening ? "Opening printer…" : "Print"}
            </button>
          </div>
        </div>
      </div>

      {/* The copy that is printed, out of sight on the screen. */}
      <div data-print-ticket ref={printRef} aria-hidden="true" className={`invisible fixed top-0 -left-[9999px] print:visible print:static ${paper === "letter" ? "w-[188mm] print:w-full" : "w-fit"}`}>
        <OrderTicket order={order} paper={paper} />
      </div>
    </>,
    document.body,
  );
}
