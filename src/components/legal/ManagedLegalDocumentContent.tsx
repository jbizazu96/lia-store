"use client";

import {useEffect, useState} from "react";
import {httpsCallable} from "firebase/functions";
import {functions} from "@/lib/firebase";
import {LegalDates} from "./LegalDates";

interface PublicDocument {title: string; version: string; effectiveDate: string; lastUpdated: string; content: string}
export function ManagedLegalDocumentContent({documentKey, fallback}: {documentKey: string; fallback: React.ReactNode}) {
  const [document, setDocument] = useState<PublicDocument | null>(null);
  useEffect(() => { let active = true; void httpsCallable<{documentKey: string}, {document: PublicDocument}>(functions, "getPublicLegalDocument")({documentKey}).then((result) => { if (active) setDocument(result.data.document); }).catch(() => undefined); return () => { active = false; }; }, [documentKey]);
  if (!document) return <>{fallback}</>;
  const paragraphs = document.content.split(/\n\s*\n/).map((value) => value.trim()).filter(Boolean);
  return (
    <>
      <LegalDates effectiveDate={document.effectiveDate} lastUpdated={document.lastUpdated} version={document.version} />
      <div className="mt-7 space-y-4 leading-7 text-slate-700">
        {paragraphs.map((paragraph, index) => /^\d+\./.test(paragraph)
          ? <h2 key={index} className="pt-5 text-xl font-bold tracking-tight text-slate-900">{paragraph}</h2>
          : <p key={index}>{paragraph}</p>)}
      </div>
    </>
  );
}
