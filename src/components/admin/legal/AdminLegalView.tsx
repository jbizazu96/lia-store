"use client";

import {useRef, useState} from "react";
import Link from "next/link";
import {FileText, LoaderCircle, Plus} from "lucide-react";
import {LegalDocumentCard} from "@/components/admin/legal/LegalDocumentCard";
import {LEGAL_LIST_HREF, LegalLoadError} from "@/components/admin/legal/LegalParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminLegalDocumentsClientService} from "@/services/legal/adminLegalDocumentsClientService";
import {groupLegalDocuments, missingBuiltIns} from "@/utils/legalDocuments";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;

/** The policies people read on the website, and any other document LIA keeps. */
export function AdminLegalView() {
  const writable = useAdminAccess().canWrite("legal_documents");
  const {application: loaded, failed, busy, error, reload, run} = useApplicationReview(adminLegalDocumentsClientService.list, adminLegalDocumentsClientService.list.last);
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);
  const missing = loaded ? missingBuiltIns(loaded.documents) : [];
  const groups = loaded ? groupLegalDocuments(loaded.documents) : [];
  const current = listPage(groups, requestedPage, PAGE_SIZE);

  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  const addMissing = () => run("import", async () => {
    try {
      for (const document of missing) await adminLegalDocumentsClientService.create(document);
    } catch (reason) {
      /* Some may already be added, so show them and only offer the rest again. */
      await reload();
      throw reason;
    }
  }, missing.length === 1 ? "Draft added." : "Drafts added.");

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Legal documents</h1>
          <p className="mt-1 text-sm text-slate-500">Terms and policies people read on the website. Signed store contracts are in Store applications.</p>
        </div>
        {writable && (
          <Link href={`${LEGAL_LIST_HREF}/new`} className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`}>
            <Plus aria-hidden="true" className="h-4 w-4" /> New document
          </Link>
        )}
      </header>

      {failed && <LegalLoadError message={loaded ? "This page couldn’t refresh, so it may be out of date." : "The documents didn’t load. Check your connection and try again."} onRetry={() => void reload()} />}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}

      {writable && missing.length > 0 && (
        <div className="flex flex-col gap-4 rounded-2xl border border-orange-200 bg-orange-50 p-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-900">LIA comes with text that isn’t here yet: {missing.map(({title}) => title).join(", ")}</p>
            <p className="mt-0.5 text-sm text-slate-600">Add {missing.length === 1 ? "it as a draft" : "them as drafts"} to read first. Nothing changes on the website until you publish.</p>
          </div>
          <button type="button" disabled={busy !== ""} onClick={() => void addMissing()} className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-4 text-sm font-semibold text-orange-800 transition-colors hover:bg-orange-100 disabled:opacity-60 ${focusRing}`}>
            {busy && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {missing.length === 1 ? "Add draft" : "Add drafts"}
          </button>
        </div>
      )}

      {!loaded ? !failed && (
        <div role="status" aria-label="Loading documents" className="animate-pulse space-y-5">
          {Array.from({length: 3}, (_, index) => <div key={index} className="h-48 rounded-2xl bg-slate-200/50" />)}
        </div>
      ) : groups.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><FileText aria-hidden="true" className="h-7 w-7" /></span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">No documents here yet</h2>
          <p className="mt-1 text-sm text-slate-500">The website shows the text that comes with LIA until you publish your own.</p>
        </div>
      ) : (
        <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-8">
          {current.items.map((group) => <LegalDocumentCard key={group.documentKey} group={group} writable={writable} />)}
          {groups.length > PAGE_SIZE && (
            <StorePagination label="Document pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={groups.length} hasNext={current.hasNext} disabled={false} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />
          )}
        </div>
      )}
    </div>
  );
}
