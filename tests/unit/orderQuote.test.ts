import {describe, expect, it} from "vitest";
import {calculatePaymentPricing} from "../../functions/src/payment/pricing/paymentPricingCalculator";
import {fulfillmentSlots} from "../../shared/delivery/fulfillmentSlots";
import {normalizeOrderDeliveryPolicy} from "../../shared/delivery/orderDeliveryPolicy";
import {fulfillmentProblem, quoteOrder, type OrderPricing} from "../../shared/delivery/orderQuote";
import type {MarketplacePricingPolicy} from "../../shared/types/marketplacePricing";
import type {Store} from "../../shared/types/store";

const policy: MarketplacePricingPolicy = {
  maxRadiusMiles: 20, baseDeliveryFeeCents: 799, baseDistanceMiles: 5, costPerMileCents: 175,
  peakSurchargeEnabled: true, peakSurchargeCents: 199, freeDeliveryMinimumCents: 15_000,
  defaultMinimumOrderCents: 1_500, serviceFeeRate: 0.05, minimumServiceFeeCents: 199,
  maximumServiceFeeCents: 999, driverMinimumPayCents: 500, pickupEnabled: true,
  pickupMaximumDistanceMiles: 30, pickupMinimumOrderCents: 500, pickupPreparationMinutes: 15,
  pickupServiceFeeRate: 0.03, pickupMinimumServiceFeeCents: 99, pickupMaximumServiceFeeCents: 499,
  freeDeliveryDriverIncentiveWithoutTipCents: 0, freeDeliveryDriverIncentiveWithTipCents: 0,
};

function pricing(distanceMiles: number | null, zone: "same_home_zone" | "customer_order_zone" = "same_home_zone", allowed = true) {
  const decision = {
    customerHomeZoneId: "z", storeHomeZoneId: "z", pricingZoneId: "z", pricingZoneName: "Z",
    zoneAccessType: zone, allowed,
  };
  return {
    store: {policy, decision, pickupDecision: {...decision, allowed: false}, storePickupEnabled: true},
    defaultPolicy: policy,
    distanceMiles,
  } satisfies OrderPricing;
}

describe("order quote", () => {
  it("matches what the server charges, to the cent", () => {
    for (const type of ["delivery", "pickup"] as const) {
      for (const subtotalAmount of [500, 2_010, 4_990, 7_777, 14_999, 15_000, 60_000]) {
        for (const distanceMiles of [0.4, 5, 7.33, 19.999]) {
          const server = calculatePaymentPricing({
            fulfillmentType: type, subtotalAmount, distanceMiles, tipAmount: 0,
            isPeakTime: type === "delivery" && policy.peakSurchargeEnabled,
            enforceMaximumDistance: true, policy, authoritativeTaxAmount: 0,
          });
          expect(quoteOrder(type, subtotalAmount, pricing(distanceMiles))).toMatchObject({
            deliveryFeeCents: server.deliveryFeeAmount, serviceFeeCents: server.serviceFeeAmount, waivedDeliveryFeeCents: 0,
          });
          const first = calculatePaymentPricing({
            fulfillmentType: type, subtotalAmount, distanceMiles, tipAmount: 0,
            isPeakTime: type === "delivery" && policy.peakSurchargeEnabled,
            enforceMaximumDistance: true, policy, authoritativeTaxAmount: 0, waiveDeliveryFee: true,
          });
          expect(first).toMatchObject({
            deliveryFeeAmount: 0,
            waivedDeliveryFeeAmount: server.deliveryFeeAmount,
            totalAmount: server.totalAmount - server.deliveryFeeAmount,
          });
          expect(quoteOrder(type, subtotalAmount, {...pricing(distanceMiles), firstOrder: true})).toMatchObject({
            deliveryFeeCents: 0, serviceFeeCents: first.serviceFeeAmount, waivedDeliveryFeeCents: first.waivedDeliveryFeeAmount,
          });
        }
      }
    }
  });

  it("uses the minimum for delivery or pickup", () => {
    expect(quoteOrder("delivery", 1_000, pricing(1)).missingCents).toBe(500);
    expect(quoteOrder("pickup", 1_000, pricing(1)).missingCents).toBe(0);
  });

  it("explains when delivery or pickup isn't possible", () => {
    expect(fulfillmentProblem("delivery", pricing(19))).toBe("");
    expect(fulfillmentProblem("delivery", pricing(null))).toBe("");
    expect(fulfillmentProblem("delivery", pricing(21))).toContain("too far");
    expect(fulfillmentProblem("delivery", pricing(21, "customer_order_zone"))).toBe("");
    expect(fulfillmentProblem("delivery", pricing(1, "same_home_zone", false))).toContain("doesn't deliver");
    expect(fulfillmentProblem("pickup", pricing(25))).toBe("");
    expect(fulfillmentProblem("pickup", pricing(31))).toContain("too far");
    expect(fulfillmentProblem("pickup", pricing(null))).toContain("Add your address");
  });
});

describe("scheduled times", () => {
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const store = {
    fulfillmentTimezone: "America/Chicago",
    schedule: days.map((day) => ({day, open: "09:00", close: "12:00", isClosed: day === "Tuesday"})),
  } as Store;

  it("stays inside opening hours in the store's timezone and skips closed days", () => {
    /* Monday 2026-12-28, 6:00 in Chicago. */
    const now = Date.parse("2026-12-28T12:00:00Z");
    const slots = fulfillmentSlots(store, normalizeOrderDeliveryPolicy({scheduling: {maximumDaysAhead: 2}}), "delivery", now);
    expect(slots.map(({start}) => start)).toEqual([
      "2026-12-28T15:30:00.000Z", "2026-12-28T16:00:00.000Z", "2026-12-28T16:30:00.000Z", "2026-12-28T17:00:00.000Z",
    ]);
  });
});
