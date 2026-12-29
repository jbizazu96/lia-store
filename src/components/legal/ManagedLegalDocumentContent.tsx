"use client";

import {useEffect, useState} from "react";
import {httpsCallable} from "@/lib/serverFunctions";
import {functions} from "@/lib/firebase";
import {LegalDates} from "./LegalDates";
import {LegalText} from "./LegalText";

interface PublicDocument {title: string; version: string; effectiveDate: string; lastUpdated: string; content: string}
export function ManagedLegalDocumentContent({documentKey, fallback}: {documentKey: string; fallback: React.ReactNode}) {
  const [document, setDocument] = useState<PublicDocument | null>(null);
  useEffect(() => { let active = true; void httpsCallable<{documentKey: string}, {document: PublicDocument}>(functions, "getPublicLegalDocument")({documentKey}).then((result) => { if (active) setDocument(result.data.document); }).catch(() => undefined); return () => { active = false; }; }, [documentKey]);
  if (!document) return <>{fallback}</>;
  return (
    <>
      <LegalDates effectiveDate={document.effectiveDate} lastUpdated={document.lastUpdated} version={document.version} />
      <LegalText content={document.content} />
    </>
  );
}
