import Link from "next/link";
import {ArrowLeft} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import type {LegalDocumentStatus} from "@/services/legal/adminLegalDocumentsClientService";
import {LEGAL_STATUS} from "@/utils/legalDocuments";

export const LEGAL_LIST_HREF = "/admin/legal-documents";

export function LegalStatusBadge({status, large = false}: {status: LegalDocumentStatus; large?: boolean}) {
  const {label, color} = LEGAL_STATUS[status];
  return <span className={`shrink-0 rounded-full font-medium ${large ? "px-3 py-1 text-sm" : "px-2.5 py-0.5 text-xs"} ${color}`}>{label}</span>;
}

export function LegalBackLink() {
  return (
    <Link href={LEGAL_LIST_HREF} className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
      <ArrowLeft aria-hidden="true" className="h-4 w-4" /> All documents
    </Link>
  );
}

export function LegalLoadError({message, onRetry}: {message: string; onRetry: () => void}) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
      <p className="text-sm font-medium text-red-800">{message}</p>
      <button data-admin-read-action type="button" onClick={onRetry} className={`h-11 rounded-xl border border-red-200 bg-white px-4 text-sm font-semibold text-red-800 hover:bg-red-100 ${focusRing}`}>Try again</button>
    </div>
  );
}

export function LegalNotFound({title, note}: {title: string; note: string}) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
      <h1 className="text-lg font-semibold text-slate-900">{title}</h1>
      <p className="mt-1 text-sm text-slate-500">{note}</p>
    </div>
  );
}
