"use client";

import {useState} from "react";
import Link from "next/link";
import {ChevronDown, ChevronRight, ExternalLink, FilePlus2, FileText} from "lucide-react";
import {LEGAL_LIST_HREF, LegalStatusBadge} from "@/components/admin/legal/LegalParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import type {ManagedLegalDocument} from "@/services/legal/adminLegalDocumentsClientService";
import {displayLegalDate, legalPage, versionLabel, type LegalDocumentGroup} from "@/utils/legalDocuments";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;

function VersionRow({document}: {document: ManagedLegalDocument}) {
  const asks = document.requiresAcceptance && legalPage(document.documentKey)?.canAskCustomers;
  return (
    <li>
      <Link href={`${LEGAL_LIST_HREF}/${document.id}`} className="group flex items-center gap-3 px-5 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-6">
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-words text-sm font-semibold text-slate-900">{versionLabel(document.version)}</span>
            <LegalStatusBadge status={document.status} />
          </span>
          <span className="mt-1 flex flex-wrap gap-x-3 text-sm text-slate-500">
            <span>In effect from {displayLegalDate(document.effectiveDate)}</span>
            {asks && document.status !== "archived" && <span>Customers must accept</span>}
          </span>
        </span>
        <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
      </Link>
    </li>
  );
}

/** One document: the version on the website, any drafts, and the older versions. */
export function LegalDocumentCard({group, writable}: {group: LegalDocumentGroup; writable: boolean}) {
  const {documentKey, title, live, drafts, old} = group;
  const [open, setOpen] = useState(false);
  const [requestedPage, setRequestedPage] = useState(1);
  const page = legalPage(documentKey);
  const current = listPage(old, requestedPage, PAGE_SIZE);
  const headingId = `legal-${documentKey}`;
  /* A new version starts from the text people read today. */
  const source = live ?? drafts[0] ?? old[0];

  return (
    <section aria-labelledby={headingId} className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
      <div className="flex flex-col gap-4 p-5 sm:p-6 lg:flex-row lg:items-start lg:justify-between">
        <div className="flex min-w-0 items-start gap-4">
          <span aria-hidden="true" className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-50 text-orange-600 sm:flex"><FileText className="h-5 w-5" /></span>
          <div className="min-w-0">
          <h2 id={headingId} className="break-words text-lg font-semibold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-sm text-slate-600">{page ? page.about : "Kept here only. It has no page on the website."}</p>
          {page && !live && <p className="mt-2 text-sm font-medium text-amber-800">Nothing is published, so the website shows the text that comes with LIA.</p>}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          {page && (
            <a href={page.path} target="_blank" rel="noreferrer" className={`inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>
              <ExternalLink aria-hidden="true" className="hidden h-4 w-4 text-slate-500 sm:block" /> View on website
            </a>
          )}
          {writable && (
            <Link href={`${LEGAL_LIST_HREF}/new?from=${source.id}`} className={`inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}>
              <FilePlus2 aria-hidden="true" className="hidden h-4 w-4 text-slate-500 sm:block" /> New version
            </Link>
          )}
        </div>
      </div>
      {(live || drafts.length > 0) && (
        <ul className="divide-y divide-slate-100 border-t border-slate-100">
          {live && <VersionRow document={live} />}
          {drafts.map((document) => <VersionRow key={document.id} document={document} />)}
        </ul>
      )}
      {old.length > 0 && (
        <div className="border-t border-slate-100">
          <button data-admin-read-action type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full items-center gap-1.5 px-5 py-3.5 text-left text-sm font-medium text-slate-600 outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:px-6">
            Older versions ({old.length}) <ChevronDown aria-hidden="true" className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
          {open && (
            <>
              <ul className="divide-y divide-slate-100 border-t border-slate-100">{current.items.map((document) => <VersionRow key={document.id} document={document} />)}</ul>
              {old.length > PAGE_SIZE && (
                <div className="border-t border-slate-100 p-5">
                  <StorePagination label={`Older versions of ${title}`} page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={old.length} hasNext={current.hasNext} disabled={false} onPrevious={() => setRequestedPage(current.page - 1)} onNext={() => setRequestedPage(current.page + 1)} />
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
