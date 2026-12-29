import {describe, expect, it, vi} from "vitest";

vi.mock("firebase-admin/firestore", () => ({getFirestore: vi.fn()}));

import {recoveryKey, refundHoldReason, refundProblemChanges, reversalsForRetry, withoutUndefined} from "../../functions/src/payment/marketplace/paymentRefundRecovery";
import type {MarketplaceRefundReversal} from "../../functions/src/payment/marketplace/paymentRefundTypes";

const now = Date.parse("2026-12-28T12:00:00Z");
const reversal = (changes: Partial<MarketplaceRefundReversal> & Record<string, unknown> = {}): MarketplaceRefundReversal =>
  ({recipientType: "store", recipientId: "s", transferId: "t", stripeTransferId: "tr_1", amount: 800, status: "pending", attemptCount: 0, ...changes});
const refund = (changes = {}, step = reversal()) =>
  ({status: "eligible" as const, createdAt: "2026-12-28T11:59:00Z", attemptCount: 0, reversals: [step], ...changes});

describe("refund recovery", () => {
  it("holds only refunds that waited more than a day without starting", () => {
    const old = {createdAt: "2026-08-13T19:43:00Z"};
    expect(refundHoldReason(refund(), now)).toBeNull();
    expect(refundHoldReason(refund(old), now)).toContain("more than a day");
    expect(refundHoldReason(refund({...old, lastError: "Database refused it"}), now)).toBe("Database refused it");
    expect(refundHoldReason(refund({...old, recoveryRequestedAt: "2026-12-28T11:00:00Z"}), now)).toBeNull();
    expect(refundHoldReason(refund(old, reversal({attemptCount: 1})), now)).toBeNull();
    expect(refundHoldReason(refund({...old, status: "processing"}), now)).toBeNull();
  });

  it("fails the refund only when taking the money back gave up", () => {
    const problem = {code: "STRIPE_REVERSAL_FAILED", message: "Stripe could not reverse"};
    const failed = (attemptCount: number) => reversal({status: "failed", attemptCount, lastError: "Insufficient funds"});
    expect(refundProblemChanges(refund({}, failed(1)), "store", problem, now)).toEqual({lastError: "Insufficient funds"});
    expect(refundProblemChanges(refund({lastError: "Insufficient funds"}, failed(2)), "store", problem, now)).toBeNull();
    expect(refundProblemChanges(refund({}, failed(3)), "store", problem, now)).toEqual({status: "failed", nextRetryAt: null, lastError: "Insufficient funds"});
    expect(refundProblemChanges(refund(), "store", {code: "INVALID_REVERSAL", message: "Bad transfer"}, now)).toMatchObject({status: "failed", lastError: "Bad transfer"});
    expect(refundProblemChanges(refund({}, reversal({status: "processing", attemptCount: 3, processingLeaseUntil: "2026-12-28T12:05:00Z"})), "store", problem, now)).toBeNull();
    expect(refundProblemChanges(refund({status: "completed"}, failed(3)), "store", problem, now)).toBeNull();
  });

  it("starts unfinished steps over and leaves finished ones alone", () => {
    const done = reversal({recipientType: "driver", status: "completed", stripeReversalId: "trr_1", attemptCount: 1});
    const [store, driver] = reversalsForRetry([reversal({status: "failed", attemptCount: 3, lastError: "x", nextRetryAt: "y"}), done]);
    expect(store).toStrictEqual(reversal());
    expect(driver).toBe(done);
  });

  it("never saves undefined and gives each retry its own Stripe key", () => {
    expect(Object.keys(withoutUndefined({a: 1, b: undefined, c: null}))).toEqual(["a", "c"]);
    expect(recoveryKey("k", {})).toBe("k");
    expect(recoveryKey("k", {recoveryCount: 2})).toBe("k-retry-2");
  });
});
