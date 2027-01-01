import {describe, expect, it} from "vitest";
import type {AdminDriverApplicationPolicy} from "@/types/adminWorkspace";
import {settingsNow} from "@/utils/settingsSummary";

describe("settings in a few words", () => {
  it("says how LIA is set now", () => {
    const now = settingsNow({
      prices: {baseDeliveryFeeCents: 499, baseDistanceMiles: 1, freeDeliveryMinimumCents: 3500},
      commission: {defaultStoreCommissionBasisPoints: 1250, defaultDriverCommissionBasisPoints: 1000, stores: [], nextCursor: null},
      drivers: {minimumAge: 21, requiredDocuments: {driversLicenseFront: true, driversLicenseBack: false}, requireStripeAccount: true} as AdminDriverApplicationPolicy,
    });
    expect(now["customer-pricing"]).toEqual({value: "$4.99", text: "delivery up to 1 mile, free from $35"});
    expect(now.commissions.value).toBe("12.5%");
    expect(now["driver-applications"].text).toBe("21 or older, 1 document and a Stripe account");
  });
  it("says nothing about what didn’t load", () => {
    expect(settingsNow({prices: null})).toEqual({});
  });
});
