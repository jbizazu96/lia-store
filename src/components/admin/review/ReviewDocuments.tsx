"use client";
/* eslint-disable @next/next/no-img-element -- protected uploads use their own signed addresses */

import {useRef, useState} from "react";
import {CheckCircle, CircleCheck, ExternalLink, FileText, IdCard, LoaderCircle} from "lucide-react";
import {StatusPill} from "@/components/admin/requests/RequestParts";
import {reviewCardClass} from "@/components/admin/review/ReviewParts";
import {focusRing} from "@/components/store/StoreFormFields";
import type {AdminReviewDocument} from "@/types/adminWorkspace";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

/** IDs stay hidden until an administrator opens them. */
const PRIVATE_DOCUMENTS = new Set(["owner-photo-id", "drivers-license"]);
const buttonClass = `inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition-colors disabled:opacity-50 ${focusRing}`;
const plain = `${buttonClass} border-slate-200 bg-white text-slate-800 hover:bg-slate-50`;
const danger = `${buttonClass} border-slate-200 bg-white text-red-700 hover:border-red-200 hover:bg-red-50`;
const approve = `${buttonClass} border-green-700 bg-green-700 text-white hover:bg-green-800`;

interface DocumentActions {
  writable: boolean;
  busy: boolean;
  onApprove: (document: AdminReviewDocument) => void;
  onReject: (document: AdminReviewDocument) => void;
  /** Gives back how to replace it, for what LIA may replace. */
  replaceOf?: (document: AdminReviewDocument) => ((file: File) => Promise<void>) | undefined;
}

interface ReviewDocumentsProps extends DocumentActions {
  documents: AdminReviewDocument[];
  /** What to look for, such as the name that should be on it. */
  hintOf: (document: AdminReviewDocument) => string;
  /** Who sends them: "store" or "driver". */
  from: string;
}

const addressesOf = ({urls, url}: AdminReviewDocument) => urls ?? (url ? [url] : []);
const sideName = (count: number, index: number) => count < 2 ? "" : index === 0 ? "Front" : "Back";

function Expiry({document}: {document: AdminReviewDocument}) {
  const [now] = useState(() => Date.now());
  if (!document.expirationDate) return null;
  const end = new Date(`${document.expirationDate}T23:59:59`);
  const expired = end.getTime() < now;
  return <span className={expired ? "font-semibold text-red-700" : ""}>{expired ? "Expired" : "Expires"} {formatOrderDateOnly(end)}</span>;
}

function ReplaceButton({uploaded, disabled, onReplace}: {uploaded: boolean; disabled: boolean; onReplace: (file: File) => Promise<void>}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const replace = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    await onReplace(file);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };
  return (
    <>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(event) => void replace(event.target.files?.[0])} />
      <button type="button" disabled={disabled || uploading} onClick={() => fileRef.current?.click()} className={plain}>
        {uploading && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {uploading ? "Uploading" : uploaded ? "Replace" : "Upload"}
      </button>
    </>
  );
}

/** A large picture of something LIA still has to look at, with what to look for. */
function ToCheck({document, hint, writable, busy, onApprove, onReject, replaceOf}: DocumentActions & {document: AdminReviewDocument; hint: string}) {
  const [unshowable, setUnshowable] = useState("");
  const addresses = addressesOf(document);
  const hidden = PRIVATE_DOCUMENTS.has(document.key);
  const onReplace = replaceOf?.(document);

  return (
    <li className={`overflow-hidden rounded-3xl border border-slate-200/80 bg-white ${hidden ? "" : "sm:grid sm:grid-cols-2"}`}>
      <div className={`flex gap-px bg-slate-100 ${hidden ? "h-32" : "h-60 sm:h-full sm:min-h-64"}`}>
        {addresses.map((address, index) => {
          const side = sideName(addresses.length, index);
          return (
            <a key={address} href={address} target="_blank" rel="noreferrer" aria-label={`Open ${document.label}${side && `, ${side.toLowerCase()}`} in a new tab`} className="group relative flex min-w-0 flex-1 items-center justify-center overflow-hidden bg-slate-100 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500">
              {hidden
                ? <span className="-mt-6 flex flex-col items-center gap-1.5 text-sm text-slate-600"><IdCard aria-hidden="true" className="h-9 w-9 text-slate-400" /> {side || "Hidden for privacy"}</span>
                : unshowable === address
                  ? <FileText aria-hidden="true" className="h-12 w-12 text-slate-400" />
                  : <img src={address} alt="" onError={() => setUnshowable(address)} className="absolute inset-0 h-full w-full object-contain" />}
              <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-slate-800 shadow-sm group-hover:text-orange-700">Open <ExternalLink aria-hidden="true" className="h-3 w-3" /></span>
            </a>
          );
        })}
      </div>
      <div className="flex min-w-0 flex-col p-5">
        <h3 className="break-words font-semibold text-slate-900">{document.label}</h3>
        <p className="mt-0.5 flex flex-wrap gap-x-2 text-sm text-slate-600">{document.required ? "Required" : "Not required"} <Expiry document={document} /></p>
        {hint && <p className="mt-3 break-words text-sm text-slate-800">{hint}</p>}
        {writable && (
          <div className="mt-auto flex flex-wrap gap-2 pt-5">
            <button type="button" disabled={busy} onClick={() => onApprove(document)} className={approve}><CheckCircle aria-hidden="true" className="h-4 w-4" /> Approve</button>
            <button type="button" disabled={busy} onClick={() => onReject(document)} className={danger}>Reject</button>
            {onReplace && <ReplaceButton uploaded disabled={busy} onReplace={onReplace} />}
          </div>
        )}
      </div>
    </li>
  );
}

/** Something already decided, or not sent yet, on one line. */
function Row({document, writable, busy, onApprove, onReject, replaceOf}: DocumentActions & {document: AdminReviewDocument}) {
  const [unshowable, setUnshowable] = useState(false);
  const addresses = addressesOf(document);
  const {reviewStatus, rejectionReason, reviewedAt} = document.review;
  const approved = reviewStatus === "approved";
  const picture = addresses.length > 0 && !PRIVATE_DOCUMENTS.has(document.key) && !unshowable;
  const Icon = PRIVATE_DOCUMENTS.has(document.key) ? IdCard : FileText;
  const pill = addresses.length === 0
    ? {label: "Not sent", color: document.required ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-700"}
    : approved ? {label: "Approved", color: "bg-green-100 text-green-800"}
      : {label: reviewStatus === "expired" ? "Expired" : "Rejected", color: "bg-red-100 text-red-800"};
  const onReplace = replaceOf?.(document);

  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0">
      <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 text-slate-400">
        {picture ? <img src={addresses[0]} alt="" onError={() => setUnshowable(true)} className="h-full w-full object-cover" /> : <Icon className="h-5 w-5" />}
      </span>
      <div className="min-w-0 flex-1 basis-44">
        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><span className="break-words text-sm font-semibold text-slate-900">{document.label}</span> <StatusPill {...pill} /></p>
        <p className="mt-0.5 flex flex-wrap gap-x-2 text-sm text-slate-600">
          {!document.required && <span>Not required</span>}
          {approved && reviewedAt && <span>Checked {formatOrderDateOnly(new Date(reviewedAt))}</span>}
          <Expiry document={document} />
        </p>
        {reviewStatus === "rejected" && rejectionReason && <p className="mt-1 break-words text-sm text-red-800">{rejectionReason}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {addresses.map((address, index) => {
          const side = sideName(addresses.length, index);
          return <a key={address} href={address} target="_blank" rel="noreferrer" aria-label={`Open ${document.label}${side && `, ${side.toLowerCase()}`} in a new tab`} className={plain}>{side || "Open"} <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" /></a>;
        })}
        {writable && onReplace && <ReplaceButton uploaded={addresses.length > 0} disabled={busy} onReplace={onReplace} />}
        {writable && addresses.length > 0 && !approved && <button type="button" disabled={busy} onClick={() => onApprove(document)} className={plain}>Approve</button>}
        {writable && addresses.length > 0 && reviewStatus !== "rejected" && <button type="button" disabled={busy} onClick={() => onReject(document)} className={danger}>Reject</button>}
      </div>
    </li>
  );
}

/** What was uploaded, in the order LIA needs it: to check, still to be sent, then done. */
export function ReviewDocuments({documents, hintOf, from, ...actions}: ReviewDocumentsProps) {
  const toCheck = documents.filter((document) => needsCheck(document));
  const done = documents.filter((document) => addressesOf(document).length > 0 && document.review.reviewStatus === "approved");
  const missing = documents.filter((document) => !toCheck.includes(document) && !done.includes(document));
  const card = (title: string, text: string, rows: AdminReviewDocument[]) => rows.length > 0 && (
    <section aria-label={title} className={reviewCardClass}>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mb-4 mt-0.5 text-sm text-slate-600">{text}</p>
      <ul className="divide-y divide-slate-100">{rows.map((document) => <Row key={document.key} document={document} {...actions} />)}</ul>
    </section>
  );

  return (
    <>
      {toCheck.length > 0 ? (
        <section aria-label="To check" className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">Check {toCheck.length === 1 ? "this one" : `these ${toCheck.length}`}</h2>
          <ul className="space-y-4">{toCheck.map((document) => <ToCheck key={document.key} document={document} hint={hintOf(document)} {...actions} />)}</ul>
        </section>
      ) : (
        <p className="flex items-center gap-2.5 rounded-3xl border border-slate-200/80 bg-white px-5 py-4 text-sm font-medium text-slate-800 sm:px-6"><CircleCheck aria-hidden="true" className="h-5 w-5 shrink-0 text-green-700" /> You checked everything that was sent.</p>
      )}
      {card(`Waiting for the ${from}`, "Not sent yet, or it has to be sent again.", missing)}
      {card("Already checked", "You can still change your answer.", done)}
    </>
  );
}

/** Sent, and nobody has decided about it. */
export function needsCheck(document: AdminReviewDocument): boolean {
  return addressesOf(document).length > 0 && document.review.reviewStatus === "pending";
}
