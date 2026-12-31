import {useCallback, useEffect, useState} from "react";
import {doc, onSnapshot, type DocumentData} from "firebase/firestore";
import {useAuth} from "@/context/AuthContext";
import {db} from "@/lib/firebase";
import {driverWorkspaceClientService, lastDriverPage} from "@/services/driver/driverWorkspaceClientService";
import type {DriverDocumentStatus, DriverPayment, DriverWorkspaceSummary} from "@/types/driverWorkspace";

const REVIEW_STATUSES = ["pending", "approved", "rejected", "expired", "missing"];

function documentsFrom(value: unknown): DriverDocumentStatus[] | null {
  if (!Array.isArray(value)) return null;
  return value.flatMap((document) => {
    if (!document || typeof document.label !== "string" || !REVIEW_STATUSES.includes(document.reviewStatus)) return [];
    return [{
      label: document.label,
      reviewStatus: document.reviewStatus,
      expirationDate: typeof document.expirationDate === "string" ? document.expirationDate : undefined,
    }];
  });
}

/* LIA's review and Stripe's answers show at once, without loading the page again. */
function withLiveStatus(summary: DriverWorkspaceSummary, live: DocumentData): DriverWorkspaceSummary {
  const stripe = live.stripe && typeof live.stripe === "object" ? live.stripe : null;
  return {
    ...summary,
    documents: documentsFrom(live.documents) ?? summary.documents,
    stripe: stripe ? {
      status: typeof stripe.status === "string" ? stripe.status : summary.stripe.status,
      transfersEnabled: stripe.transfersEnabled === true,
      payoutsEnabled: stripe.payoutsEnabled === true,
      requiresAction: stripe.requiresAction === true,
    } : summary.stripe,
  };
}

/** Everything on the driver's Home. Shows what it showed last while it loads again. */
export function useDriverHome() {
  const {user} = useAuth();
  const [summary, setSummary] = useState<DriverWorkspaceSummary | null>(null);
  const [payments, setPayments] = useState<DriverPayment[] | null>(null);
  const [live, setLive] = useState<DocumentData | null>(null);
  const [failed, setFailed] = useState(false);
  const [paymentsFailed, setPaymentsFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    setPaymentsFailed(false);
    setSummary((shown) => shown ?? lastDriverPage.summary());
    setPayments((shown) => shown ?? lastDriverPage.payments()?.payments ?? null);
    void driverWorkspaceClientService.getSummary().then(setSummary).catch(() => setFailed(true));
    void driverWorkspaceClientService.getPayments().then((page) => setPayments(page.payments)).catch(() => setPaymentsFailed(true));
  }, []);

  useEffect(() => {
    if (!user) return;
    queueMicrotask(load);
    return onSnapshot(
      doc(db, "driverWorkspaceStatuses", user.uid),
      (snapshot) => setLive(snapshot.data() ?? null),
      (error) => console.error("Unable to follow the driver's status:", error),
    );
  }, [load, user]);

  return {
    summary: summary && live ? withLiveStatus(summary, live) : summary,
    payments,
    failed,
    paymentsFailed,
    reload: load,
  };
}
