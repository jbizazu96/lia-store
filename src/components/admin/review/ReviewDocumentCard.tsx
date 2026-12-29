"use client";
/* eslint-disable @next/next/no-img-element -- protected uploads use their own signed addresses */

import {useRef, useState} from "react";
import {CheckCircle, ExternalLink, FileText, IdCard, LoaderCircle} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import type {AdminReviewDocument} from "@/types/adminWorkspace";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const REVIEW: Record<AdminReviewDocument["review"]["reviewStatus"], {label: string; color: string}> = {
  pending: {label: "To review", color: "bg-orange-100 text-orange-800"},
  approved: {label: "Approved", color: "bg-green-100 text-green-800"},
  rejected: {label: "Rejected", color: "bg-red-100 text-red-800"},
  expired: {label: "Expired", color: "bg-red-100 text-red-800"},
};
/** IDs stay hidden until an administrator opens them. */
const PRIVATE_DOCUMENTS = new Set(["owner-photo-id", "drivers-license"]);
const smallButton = `inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-3.5 text-sm font-semibold transition-colors disabled:opacity-50 ${focusRing}`;

interface ReviewDocumentCardProps {
  document: AdminReviewDocument;
  writable: boolean;
  busy: boolean;
  onApprove: () => void;
  onReject: () => void;
  /** Only the logo and banner can be replaced by LIA. */
  onReplace?: (file: File) => Promise<void>;
}

export function ReviewDocumentCard({document, writable, busy, onApprove, onReject, onReplace}: ReviewDocumentCardProps) {
  const [unshowable, setUnshowable] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const {reviewStatus, rejectionReason} = document.review;
  const urls = document.urls ?? (document.url ? [document.url] : []);
  const url = urls[0] ?? "";
  const expiration = document.expirationDate ? new Date(`${document.expirationDate}T23:59:59`) : null;
  const [now] = useState(() => Date.now());
  const expired = expiration !== null && expiration.getTime() < now;
  const badge = url ? REVIEW[reviewStatus] : {label: "Missing", color: document.required ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-700"};

  const replace = async (file: File | undefined) => {
    if (!file || !onReplace) return;
    setUploading(true);
    await onReplace(file);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-slate-200">
      {url ? (
        <div className="flex h-36 divide-x divide-white bg-slate-100">
          {urls.map((address, index) => {
            const side = urls.length > 1 ? (index === 0 ? "Front" : "Back") : "";
            return (
              <a key={address} href={address} target="_blank" rel="noreferrer" aria-label={`Open ${document.label}${side && `, ${side.toLowerCase()}`} in a new tab`} className="group relative flex min-w-0 flex-1 items-center justify-center outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500">
                {PRIVATE_DOCUMENTS.has(document.key)
                  ? <span className="flex flex-col items-center gap-2 text-sm text-slate-600"><IdCard aria-hidden="true" className="h-9 w-9 text-slate-400" /> {side || "Hidden for privacy"}</span>
                  : unshowable === address
                    ? <FileText aria-hidden="true" className="h-9 w-9 text-slate-400" />
                    : <img src={address} alt="" onError={() => setUnshowable(address)} className="h-full w-full object-contain" />}
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-lg bg-white/95 px-2 py-1 text-xs font-medium text-slate-800 shadow-sm group-hover:text-orange-700">Open <ExternalLink aria-hidden="true" className="h-3 w-3" /></span>
              </a>
            );
          })}
        </div>
      ) : (
        <div className="flex h-36 items-center justify-center bg-slate-50 text-sm text-slate-500">Nothing uploaded</div>
      )}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold text-slate-900">{document.label}</p>
            <p className="text-xs text-slate-500">{document.required ? "Required" : "Optional"}{expiration && !expired && ` · Expires ${formatOrderDateOnly(expiration)}`}</p>
            {expiration && expired && <p className="text-xs font-semibold text-red-700">Expired {formatOrderDateOnly(expiration)}</p>}
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.color}`}>{badge.label}</span>
        </div>
        {reviewStatus === "rejected" && rejectionReason && <p className="mt-2 break-words text-sm text-red-800">{rejectionReason}</p>}
        {writable && (url || onReplace) && (
          <div className="mt-auto flex flex-wrap gap-2 pt-4">
            {url && reviewStatus !== "approved" && <button type="button" disabled={busy || uploading} onClick={onApprove} className={`${smallButton} border-green-700 bg-green-700 text-white hover:bg-green-800`}><CheckCircle aria-hidden="true" className="h-4 w-4" /> Approve</button>}
            {url && reviewStatus !== "rejected" && <button type="button" disabled={busy || uploading} onClick={onReject} className={`${smallButton} border-slate-200 bg-white text-red-700 hover:border-red-200 hover:bg-red-50`}>Reject</button>}
            {onReplace && (
              <>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden onChange={(event) => void replace(event.target.files?.[0])} />
                <button type="button" disabled={busy || uploading} onClick={() => fileRef.current?.click()} className={`${smallButton} border-slate-200 bg-white text-slate-800 hover:bg-slate-50`}>
                  {uploading && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {uploading ? "Uploading" : url ? "Replace" : "Upload"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </li>
  );
}
