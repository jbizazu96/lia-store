"use client";

import {useState} from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {ExternalLink} from "lucide-react";
import {LegalDocumentForm} from "@/components/admin/legal/LegalDocumentForm";
import {LEGAL_LIST_HREF, LegalBackLink, LegalLoadError, LegalNotFound, LegalStatusBadge} from "@/components/admin/legal/LegalParts";
import {ActionButton, Fact, reviewCardClass} from "@/components/admin/review/ReviewParts";
import {LegalDates} from "@/components/legal/LegalDates";
import {LegalText} from "@/components/legal/LegalText";
import {focusRing} from "@/components/store/StoreFormFields";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {adminLegalDocumentsClientService, type LegalDocumentInput, type ManagedLegalDocument} from "@/services/legal/adminLegalDocumentsClientService";
import {BUILT_IN_DOCUMENTS, displayLegalDate, legalPage, versionLabel} from "@/utils/legalDocuments";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const day = (value: string | null) => value ? formatOrderDateOnly(new Date(value)) : "";

/** One version: a draft to edit and publish, or a published one to read. */
export function AdminLegalDocumentView({documentId}: {documentId: string}) {
  const router = useRouter();
  const writable = useAdminAccess().canWrite("legal_documents");
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const {application: loaded, failed, busy, error, setError, reload, run} = useApplicationReview(adminLegalDocumentsClientService.list);
  const [deleting, setDeleting] = useState(false);
  const document = loaded?.documents.find(({id}) => id === documentId) ?? null;
  const live = loaded?.documents.find(({documentKey, status}) => documentKey === document?.documentKey && status === "published") ?? null;
  const page = document && legalPage(document.documentKey);
  const editing = document?.status === "draft" && writable;

  const save = async (draft: LegalDocumentInput) => {
    await adminLegalDocumentsClientService.update(documentId, draft);
    await reload();
    showSuccess("Draft saved.");
  };

  const publish = async (saveChanges: () => Promise<boolean>) => {
    if (!document || !await saveChanges()) return;
    /* Ask with what was just saved, not what this page started with. */
    let saved: ManagedLegalDocument | undefined;
    try {
      saved = (await adminLegalDocumentsClientService.list()).documents.find(({id}) => id === documentId);
    } catch {
      saved = undefined;
    }
    if (!saved) {
      setError("This draft couldn’t be checked before publishing. Please try again.");
      return;
    }
    const message = page
      ? [`It ${live ? `replaces ${versionLabel(live.version).toLowerCase()}` : "goes"} on the website right away.`, page.canAskCustomers && saved.requiresAcceptance && "Customers can’t keep using LIA until they accept it.", "You can’t edit it after this."].filter(Boolean).join(" ")
      : "It becomes the current version for your team. You can’t edit it after this.";
    if (await confirm({title: `Publish ${versionLabel(document.version).toLowerCase()}?`, message, confirmLabel: "Publish", cancelLabel: "Not yet"})) {
      await run("publish", () => adminLegalDocumentsClientService.publish(documentId), "Published.");
    }
  };

  const remove = async () => {
    if (!await confirm({title: "Delete this draft?", message: "This can’t be undone.", confirmLabel: "Delete draft", cancelLabel: "Keep draft", destructive: true})) return;
    setDeleting(true);
    setError("");
    try {
      await adminLegalDocumentsClientService.deleteDraft(documentId);
      showSuccess("Draft deleted.");
      router.replace(LEGAL_LIST_HREF);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The draft could not be deleted. Please try again.");
      setDeleting(false);
    }
  };

  const takeDown = async () => {
    if (!document) return;
    const builtIn = BUILT_IN_DOCUMENTS.find(({documentKey}) => documentKey === document.documentKey);
    const message = page && builtIn
      ? `The website goes back to the text that comes with LIA (${versionLabel(builtIn.version).toLowerCase()}).${page.canAskCustomers ? " Customers who haven’t accepted that version must do it before they continue." : ""} You can’t put this version back, only write a new one from it.`
      : "It moves to older versions. You can’t put it back, only write a new one from it.";
    if (await confirm({title: "Stop using this version?", message, confirmLabel: "Stop using it", cancelLabel: "Keep it", destructive: true})) {
      await run("archive", () => adminLegalDocumentsClientService.archive(documentId), "Moved to older versions.");
    }
  };

  const working = busy !== "" || deleting;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <LegalBackLink />
      {document && (
        <header>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="min-w-0 break-words text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{document.title}</h1>
            <LegalStatusBadge status={document.status} large />
          </div>
          <p className="mt-1 break-words text-sm text-slate-500">{versionLabel(document.version)}</p>
        </header>
      )}
      {failed && <LegalLoadError message={loaded ? "This page couldn’t refresh, so it may be out of date." : "This page didn’t load. Check your connection and try again."} onRetry={() => void reload()} />}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}

      {document && editing && (
        <LegalDocumentForm
          initial={document}
          isNewDocument={false}
          isNew={false}
          onSave={save}
          side={(saveChanges, saving) => (
            <section aria-labelledby="publish-heading" className={reviewCardClass}>
              <h2 id="publish-heading" className="text-base font-semibold text-slate-900">Ready to publish?</h2>
              <p className="mt-1 text-sm text-slate-600">{!page ? "The website has no page for this document, so only your team sees it." : live ? `The website shows ${versionLabel(live.version).toLowerCase()} until you publish this one.` : "The website shows the text that comes with LIA until you publish this."}</p>
              <div className="mt-4 space-y-2.5">
                <ActionButton label="Publish" tone="primary" busy={busy === "publish"} disabled={working || saving} onClick={() => void publish(saveChanges)} />
                <ActionButton label="Delete draft" tone="danger" busy={deleting} disabled={working || saving} onClick={() => void remove()} />
              </div>
            </section>
          )}
        />
      )}

      {document && !editing && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <section aria-labelledby="version-heading" className={`${reviewCardClass} lg:sticky lg:top-20 lg:order-last`}>
            <h2 id="version-heading" className="text-base font-semibold text-slate-900">{document.status === "published" ? page ? "On the website now" : "Current version" : document.status === "draft" ? "Not published yet" : "No longer used"}</h2>
            <dl className="mt-4 space-y-3">
              {document.publishedAt && <Fact label="Published">{day(document.publishedAt)}</Fact>}
              {document.archivedAt && <Fact label="Stopped">{day(document.archivedAt)}</Fact>}
              {page?.canAskCustomers && <Fact label="Customers must accept">{document.requiresAcceptance ? "Yes" : "No"}</Fact>}
              {document.changeSummary && <Fact label="What changed"><span className="whitespace-pre-line">{document.changeSummary}</span></Fact>}
            </dl>
            <div className="mt-5 space-y-2.5">
              {writable && <Link href={`${LEGAL_LIST_HREF}/new?from=${document.id}`} className={`inline-flex h-11 w-full items-center justify-center rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`}>Write a new version</Link>}
              {document.status === "published" && page && (
                <a href={page.path} target="_blank" rel="noreferrer" className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 ${focusRing}`}><ExternalLink aria-hidden="true" className="h-4 w-4 text-slate-500" /> View on website</a>
              )}
              {document.status === "published" && writable && <ActionButton label="Stop using it" tone="danger" busy={busy === "archive"} disabled={working} onClick={() => void takeDown()} />}
            </div>
          </section>
          <article className={`${reviewCardClass} min-w-0`}>
            <LegalDates effectiveDate={displayLegalDate(document.effectiveDate)} lastUpdated={displayLegalDate(document.lastUpdated)} version={document.version} />
            <LegalText content={document.content} />
          </article>
        </div>
      )}

      {loaded && !document && <LegalNotFound title="This version doesn’t exist" note="It may have been deleted." />}
      {!loaded && !failed && <div role="status" aria-label="Loading document" className="animate-pulse space-y-5"><div className="h-9 w-64 rounded-lg bg-slate-200/70" /><div className="h-96 rounded-2xl bg-slate-200/50" /></div>}
    </div>
  );
}
