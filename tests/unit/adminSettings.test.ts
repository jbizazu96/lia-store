import {describe, expect, it} from "vitest";
import {calculatePaymentPricing} from "../../functions/src/payment/pricing/paymentPricingCalculator";
import {parseMarketplacePricingPolicy} from "../../functions/src/payment/pricing/marketplacePricingPolicy";
import {activityDetails, activityLink, activityTitle} from "@/utils/activityLog";
import {PRICE_FIELDS, PRICE_RULES, priceExample, priceProblems, type PriceField} from "@/utils/adminPrices";
import {numberProblem, numberToText, textToNumber} from "@/utils/settingsNumbers";

const saved: Record<PriceField, number> = {
  baseDeliveryFeeCents: 599, baseDistanceMiles: 3, costPerMileCents: 175, maxRadiusMiles: 25, freeDeliveryMinimumCents: 20_000, peakSurchargeCents: 199,
  serviceFeeRate: 0.05, minimumServiceFeeCents: 199, maximumServiceFeeCents: 999, defaultMinimumOrderCents: 5_000, driverMinimumPayCents: 500,
  freeDeliveryDriverIncentiveWithoutTipCents: 500, freeDeliveryDriverIncentiveWithTipCents: 300, pickupMinimumOrderCents: 3_000, pickupPreparationMinutes: 30,
  pickupServiceFeeRate: 0.055, pickupMinimumServiceFeeCents: 299, pickupMaximumServiceFeeCents: 699, pickupMaximumDistanceMiles: 30,
};
const typed = (changes: Record<string, string | boolean> = {}) => ({...Object.fromEntries(PRICE_FIELDS.map((field) => [field, numberToText(saved[field], PRICE_RULES[field])])), peakSurchargeEnabled: false, pickupEnabled: true, ...changes});

describe("numbers in settings", () => {
  it("shows and saves every price without changing it", () => {
    for (const field of PRICE_FIELDS) expect(textToNumber(String(typed()[field]), PRICE_RULES[field])).toBe(saved[field]);
    expect(textToNumber("12.5", {kind: "basisPoints"})).toBe(1250);
    expect(numberToText(undefined, {kind: "money"})).toBe("");
  });

  it("explains what is wrong", () => {
    const rate = {label: "Rate", kind: "basisPoints", min: 0, max: 50} as const;
    expect(numberProblem("", rate)).toBe("Enter a number.");
    expect(numberProblem("-5", rate)).toBe("Enter a number.");
    expect(numberProblem("50.01", rate)).toBe("Use 0% to 50%.");
    expect(numberProblem("1.234", rate)).toBe("Use at most two decimals.");
    expect(numberProblem("1,250.10", {label: "Fee", kind: "money", min: 0})).toBeNull();
    expect(numberProblem("2.5", {label: "Days", kind: "days", min: 1, max: 30})).toBe("Use a whole number.");
    expect(numberProblem("0", {label: "Miles", kind: "miles", min: 1})).toBe("Use 1 or more.");
  });
});

describe("customer prices", () => {
  it("refuses the same mismatches as the server", () => {
    expect(priceProblems(typed())).toEqual({});
    for (const [field, value] of [["baseDistanceMiles", "26"], ["driverMinimumPayCents", "6.00"], ["minimumServiceFeeCents", "10.00"], ["pickupMinimumServiceFeeCents", "7.00"]] as const) {
      const values = typed({[field]: value});
      expect(Object.keys(priceProblems(values))).toHaveLength(1);
      expect(() => parseMarketplacePricingPolicy({...saved, [field]: textToNumber(value, PRICE_RULES[field])})).toThrow();
    }
  });

  it("gives the same example as checkout", () => {
    const policy = parseMarketplacePricingPolicy(saved);
    for (const [subtotal, miles, peak] of [[6_000, 5, false], [6_000, 2, true], [30_000, 10, true], [19_999, 25, false]] as const) {
      const server = calculatePaymentPricing({policy, subtotalAmount: subtotal, distanceMiles: miles, tipAmount: 0, isPeakTime: peak, authoritativeTaxAmount: 0});
      expect(priceExample(typed({peakSurchargeEnabled: peak}), subtotal, miles)).toMatchObject({deliveryCents: server.deliveryFeeAmount, serviceCents: server.serviceFeeAmount, refused: null});
    }
    expect(priceExample(typed(), 4_000, 5)?.refused).toBe("minimum");
    expect(priceExample(typed(), 6_000, 26)?.refused).toBe("distance");
    expect(priceExample(typed({serviceFeeRate: ""}), 6_000, 5)).toBeNull();
  });
});

describe("activity log", () => {
  it("turns actions and details into words", () => {
    expect(activityTitle("store_approved")).toBe("Store approved");
    expect(activityTitle("product_category.icon_uploaded")).toBe("Product category icon uploaded");
    expect(activityTitle("marketplace.pricing_policy_updated")).toBe("Customer prices changed");
    expect(activityDetails({basisPoints: 1250})).toEqual([{label: "LIA keeps", value: "12.5%"}]);
    expect(activityDetails({basisPoints: null})).toEqual([{label: "LIA keeps", value: "Standard rate"}]);
    expect(activityDetails({previousName: "Rice", name: "Rice", orderZoneIds: "", cursor: null, logoRequired: true, peakSurchargeCents: 199, serviceFeeRate: 0.05, storeKinds: "a,b"})).toEqual([
      {label: "Name", value: "Rice"}, {label: "Logo required", value: "Yes"}, {label: "Peak surcharge", value: "$1.99"}, {label: "Service fee rate", value: "5%"}, {label: "Store kinds", value: "a, b"},
    ]);
  });

  it("links only to things that still exist", () => {
    expect(activityLink({action: "store_approved", target: {type: "store_application", id: "s1"}})).toBe("/admin/store-applications/s1");
    expect(activityLink({action: "delivery_zone.deleted", target: {type: "deliveryZone", id: "z1"}})).toBeNull();
    expect(activityLink({action: "x", target: {type: "settings", id: "orderDelivery"}})).toBeNull();
  });
});
