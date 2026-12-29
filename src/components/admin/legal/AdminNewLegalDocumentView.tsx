"use client";

import {useRouter} from "next/navigation";
import {LegalDocumentForm} from "@/components/admin/legal/LegalDocumentForm";
import {LEGAL_LIST_HREF, LegalBackLink, LegalLoadError, LegalNotFound} from "@/components/admin/legal/LegalParts";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminLegalDocumentsClientService, type LegalDocumentInput} from "@/services/legal/adminLegalDocumentsClientService";
import {documentKeyFrom, legalDateLabel, nextVersion, today, versionLabel} from "@/utils/legalDocuments";

/** Starts a new version from an existing one, or a new document when there is none. */
export function AdminNewLegalDocumentView({fromId}: {fromId: string | null}) {
  const router = useRouter();
  const writable = useAdminAccess().canWrite("legal_documents");
  const {showSuccess} = useSuccessToast();
  const {application: loaded, failed, reload} = useApplicationReview(adminLegalDocumentsClientService.list);
  const documents = loaded?.documents ?? [];
  const source = documents.find(({id}) => id === fromId) ?? null;
  const ready = loaded && writable && (source || !fromId);
  const version = source ? nextVersion(source.documentKey, documents) : "";

  const initial: LegalDocumentInput = {
    documentKey: source?.documentKey ?? "",
    title: source?.title ?? "",
    audience: source?.audience ?? "customer",
    version,
    content: source?.content ?? "",
    effectiveDate: legalDateLabel(today()),
    lastUpdated: legalDateLabel(today()),
    changeSummary: "",
    requiresAcceptance: source?.requiresAcceptance ?? false,
  };

  const checkTitle = (title: string) => {
    const key = documentKeyFrom(title);
    if (!key) return "Use letters or numbers in the title.";
    if (documents.some((document) => document.documentKey === key || document.title.trim().toLowerCase() === title.toLowerCase())) return "There’s already a document with this title. Go back and choose New version on it.";
  };

  const save = async (draft: LegalDocumentInput) => {
    const documentKey = source ? source.documentKey : documentKeyFrom(draft.title);
    const {id} = await adminLegalDocumentsClientService.create({...draft, documentKey, version: source ? version : nextVersion(documentKey, documents)});
    showSuccess("Draft saved.");
    router.replace(`${LEGAL_LIST_HREF}/${id}`);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <LegalBackLink />
      {ready && (
        <>
          <header>
            <h1 className="break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{source ? `New version of ${source.title}` : "New document"}</h1>
            <p className="mt-1 text-sm text-slate-500">{source ? `This will be ${versionLabel(version).toLowerCase()}. It starts with the text of ${versionLabel(source.version).toLowerCase()}.` : "It’s kept here for your team. The website has no page for new documents."}</p>
          </header>
          <LegalDocumentForm initial={initial} isNewDocument={!source} isNew checkTitle={source ? undefined : checkTitle} onSave={save} />
        </>
      )}
      {failed && !loaded && <LegalLoadError message="This page didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {loaded && !ready && <LegalNotFound title={writable ? "This version doesn’t exist" : "You can’t write documents"} note={writable ? "It may have been deleted." : "Your account can only view them."} />}
      {!loaded && !failed && <div role="status" aria-label="Loading" className="animate-pulse space-y-5"><div className="h-9 w-64 rounded-lg bg-slate-200/70" /><div className="h-96 rounded-2xl bg-slate-200/50" /></div>}
    </div>
  );
}
