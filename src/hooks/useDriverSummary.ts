import {useCallback, useEffect, useState} from "react";
import {doc, onSnapshot, type DocumentData} from "firebase/firestore";
import {useAuth} from "@/context/AuthContext";
import {db} from "@/lib/firebase";
import {driverWorkspaceClientService, lastDriverPage} from "@/services/driver/driverWorkspaceClientService";
import type {DriverDocumentStatus, DriverWorkspaceSummary} from "@/types/driverWorkspace";

const REVIEW_STATUSES = ["pending", "approved", "rejected", "expired", "missing"];

/* The live copy has only the state and the end date; the rest stays from the server's answer. */
function withLiveDocuments(documents: DriverDocumentStatus[], live: unknown): DriverDocumentStatus[] {
  if (!Array.isArray(live)) return documents;
  return documents.map((document) => {
    const now = live.find((item) => item?.label === document.label);
    if (!now || !REVIEW_STATUSES.includes(now.reviewStatus)) return document;
    return {...document, reviewStatus: now.reviewStatus, expirationDate: typeof now.expirationDate === "string" ? now.expirationDate : undefined};
  });
}

/* LIA's review and Stripe's answers show at once, without loading the page again. */
function withLiveStatus(summary: DriverWorkspaceSummary, live: DocumentData): DriverWorkspaceSummary {
  const stripe = live.stripe && typeof live.stripe === "object" ? live.stripe : null;
  return {
    ...summary,
    documents: withLiveDocuments(summary.documents, live.documents),
    stripe: stripe ? {
      status: typeof stripe.status === "string" ? stripe.status : summary.stripe.status,
      transfersEnabled: stripe.transfersEnabled === true,
      payoutsEnabled: stripe.payoutsEnabled === true,
      requiresAction: stripe.requiresAction === true,
    } : summary.stripe,
  };
}

/** The driver's account. Shows what it showed last while it loads again. */
export function useDriverSummary() {
  const {user} = useAuth();
  const [summary, setSummary] = useState<DriverWorkspaceSummary | null>(null);
  const [live, setLive] = useState<DocumentData | null>(null);
  const [failed, setFailed] = useState(false);
  /* Forms wait for this, so that old values are never saved over new ones. */
  const [current, setCurrent] = useState(false);

  const saved = useCallback((value: DriverWorkspaceSummary) => {
    setSummary(value);
    setCurrent(true);
    setFailed(false);
  }, []);

  const load = useCallback(async (fresh = false) => {
    setFailed(false);
    setSummary((shown) => shown ?? lastDriverPage.summary());
    try {
      saved(await driverWorkspaceClientService.getSummary(fresh));
    } catch {
      setFailed(true);
    }
  }, [saved]);

  useEffect(() => {
    if (!user) return;
    queueMicrotask(() => void load());
    let first = true;
    return onSnapshot(
      doc(db, "driverWorkspaceStatuses", user.uid),
      (snapshot) => {
        setLive(snapshot.data() ?? null);
        /* Something changed while the page is open: get the reason with it. */
        if (!first) void load(true);
        first = false;
      },
      (error) => console.error("Unable to follow the driver's status:", error),
    );
  }, [load, user]);

  return {summary: summary && live ? withLiveStatus(summary, live) : summary, current, failed, load, saved};
}
