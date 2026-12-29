/*
|--------------------------------------------------------------------------
| Payment Refund Recovery
|--------------------------------------------------------------------------
|
| A refund first takes money back from the store and driver. When that step
| gives up, the refund itself must become "failed" with the reason, or it
| stays "eligible" forever and no administrator can see or retry it.
|
*/

import {getFirestore} from "firebase-admin/firestore";
import type {MarketplacePaymentRefund, MarketplaceRefundReversal} from "./paymentRefundTypes";

type RecoverableRefund = Pick<MarketplacePaymentRefund, "status" | "createdAt" | "attemptCount" | "reversals" | "lastError" | "recoveryRequestedAt">;
type StoredReversal = MarketplaceRefundReversal & {
  nextRetryAt?: string;
  processingStartedAt?: string;
  processingLeaseUntil?: string;
};

export const MAXIMUM_REVERSAL_ATTEMPTS = 3;
const HOLD_AFTER_MS = 24 * 60 * 60 * 1000;
const HOLD_REASON = "This refund waited more than a day without being sent. Check that the customer wasn't refunded another way, then try again.";

/* Trying again can't fix these without someone looking first. */
const PERMANENT_CODES = ["INVALID_ARGUMENT", "INVALID_REVERSAL", "REVERSAL_NOT_FOUND", "MAXIMUM_ATTEMPTS_REACHED"];

/** Firestore refuses undefined values, even inside arrays. */
export function withoutUndefined<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined)) as T;
}

/**
 * Money must not leave long after it was approved without a person agreeing
 * again. Returns the reason to hold the refund, or null to go ahead.
 */
export function refundHoldReason(refund: RecoverableRefund, now: number): string | null {
  const started = refund.attemptCount > 0 || refund.reversals.some((reversal) => reversal.attemptCount > 0);
  const requestedAt = Date.parse(refund.recoveryRequestedAt ?? refund.createdAt);
  const unsent = refund.status === "eligible" || refund.status === "pending";
  if (!unsent || started || !(now - requestedAt > HOLD_AFTER_MS)) return null;
  return refund.lastError || HOLD_REASON;
}

/** What to save on the refund after taking money back failed, or null for nothing. */
export function refundProblemChanges(
  refund: RecoverableRefund,
  recipientType: "store" | "driver",
  problem: {code: string; message: string},
  now: number,
): {status?: "failed"; nextRetryAt?: null; lastError: string} | null {
  if (!["pending", "eligible", "failed"].includes(refund.status)) return null;
  const reversal = refund.reversals.find((item) => item.recipientType === recipientType) as StoredReversal | undefined;
  /* Another worker is on it. */
  if (reversal?.status === "processing" && Date.parse(reversal.processingLeaseUntil ?? "") > now) return null;

  const lastError = (reversal?.lastError || problem.message).slice(0, 1_000);
  const gaveUp = PERMANENT_CODES.includes(problem.code) || (reversal?.attemptCount ?? 0) >= MAXIMUM_REVERSAL_ATTEMPTS;
  if (gaveUp) return {status: "failed", nextRetryAt: null, lastError};
  return refund.lastError === lastError ? null : {lastError};
}

/** The steps still to do, ready to start over. Finished steps stay finished. */
export function reversalsForRetry(reversals: MarketplaceRefundReversal[]): MarketplaceRefundReversal[] {
  return reversals.map((reversal) => reversal.status === "completed" || reversal.status === "not_required"
    ? reversal
    : withoutUndefined<StoredReversal>({
      ...reversal,
      status: "pending",
      attemptCount: 0,
      lastError: undefined,
      nextRetryAt: undefined,
      processingStartedAt: undefined,
      processingLeaseUntil: undefined,
    }));
}

/**
 * A retry chosen by an administrator needs its own Stripe key, because
 * Stripe answers a repeated key with the first answer, even an error.
 */
export function recoveryKey(key: string, refund: Pick<MarketplacePaymentRefund, "recoveryCount">): string {
  return refund.recoveryCount ? `${key}-retry-${refund.recoveryCount}` : key;
}

function refundReference(refundId: string) {
  return getFirestore("default").collection("paymentRefunds").doc(refundId);
}

/** Marks a refund that waited too long as failed. Returns the reason, or null when it may be sent. */
export async function holdOverdueRefund(refundId: string): Promise<string | null> {
  const reference = refundReference(refundId);
  return getFirestore("default").runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) return null;
    const reason = refundHoldReason(snapshot.data() as MarketplacePaymentRefund, Date.now());
    if (reason) transaction.update(reference, {status: "failed", nextRetryAt: null, lastError: reason, updatedAt: new Date().toISOString()});
    return reason;
  });
}

export async function recordRefundProblem(
  refundId: string,
  recipientType: "store" | "driver",
  problem: {code: string; message: string},
): Promise<void> {
  const reference = refundReference(refundId);
  await getFirestore("default").runTransaction(async (transaction) => {
    const snapshot = await transaction.get(reference);
    if (!snapshot.exists) return;
    const changes = refundProblemChanges(snapshot.data() as MarketplacePaymentRefund, recipientType, problem, Date.now());
    if (changes) transaction.update(reference, {...changes, updatedAt: new Date().toISOString()});
  });
}
