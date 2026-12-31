"use client";

import {useState} from "react";
import {Car, CreditCard, ShieldCheck, type LucideIcon} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {useSuccessToast} from "@/context/SuccessToastContext";
import type {DriverDocumentStatus} from "@/types/driverWorkspace";
import {documentState, endsWhen, type DocumentState} from "@/utils/driverTodos";
import {DocumentForm} from "./DocumentForm";

const TITLES: Record<string, {title: string; icon: LucideIcon}> = {
  "Driver license": {title: "Driver’s license", icon: CreditCard},
  "Vehicle insurance": {title: "Car insurance", icon: ShieldCheck},
  "Vehicle registration": {title: "Car registration", icon: Car},
};

const STATES: Record<DocumentState, {label: string; color: string; action: string; urgent: boolean}> = {
  missing: {label: "Not added", color: "bg-red-50 text-red-700", action: "Add it", urgent: true},
  refused: {label: "Refused", color: "bg-red-50 text-red-700", action: "Send it again", urgent: true},
  ended: {label: "Ended", color: "bg-red-50 text-red-700", action: "Add the new one", urgent: true},
  soon: {label: "Ends soon", color: "bg-amber-50 text-amber-800", action: "Add the new one", urgent: true},
  checking: {label: "LIA is checking it", color: "bg-slate-100 text-slate-700", action: "Send another photo", urgent: false},
  approved: {label: "Approved", color: "bg-green-50 text-green-700", action: "Replace it", urgent: false},
};

function endDate(value: string): string {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-US", {month: "long", day: "numeric", year: "numeric"});
}

function DocumentCard({document, onSend}: {document: DriverDocumentStatus; onSend: () => void}) {
  const state = documentState(document);
  const {label, color, action, urgent} = STATES[state];
  const {title, icon: Icon} = TITLES[document.label] ?? {title: document.label, icon: CreditCard};
  const {expirationDate, rejectionReason} = document;

  return (
    <li className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6">
      <div className="flex items-start gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-5 w-5" /></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h2 className="font-semibold text-slate-900">{title}</h2>
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>{label}</span>
          </div>
          {expirationDate && state !== "refused" && (
            <p className="mt-1 text-sm text-slate-600">{state === "ended" ? "Ended" : "Ends"} {endDate(expirationDate)}{state === "soon" ? `, ${endsWhen(expirationDate)}` : ""}</p>
          )}
          {state === "refused" && <p className="mt-1 break-words text-sm text-slate-600">{rejectionReason ? `LIA’s reason: ${rejectionReason}` : "LIA couldn’t approve the last photo."}</p>}
        </div>
      </div>
      <button type="button" onClick={onSend} aria-label={`${action}: ${title}`} className={`mt-4 h-11 w-full rounded-xl px-5 text-sm font-semibold transition-colors sm:ml-[3.75rem] sm:w-auto ${focusRing} ${urgent ? "bg-orange-600 text-white hover:bg-orange-700" : "border border-slate-200 bg-white text-slate-800 hover:bg-slate-50"}`}>{action}</button>
    </li>
  );
}

/** The driver's three documents: how each one stands and how to send a new one. */
export function DocumentsView({documents, onSent}: {documents: DriverDocumentStatus[]; onSent: () => void}) {
  const {showSuccess} = useSuccessToast();
  const [sending, setSending] = useState<DriverDocumentStatus | null>(null);

  return (
    <>
      <ul className="space-y-4">
        {documents.map((document) => <DocumentCard key={document.label} document={document} onSend={() => setSending(document)} />)}
      </ul>
      {sending && (
        <DocumentForm
          document={sending}
          onClose={() => setSending(null)}
          onSent={() => {
            setSending(null);
            showSuccess("Sent. LIA will check it.");
            onSent();
          }}
        />
      )}
    </>
  );
}
