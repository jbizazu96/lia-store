import {describe, expect, it, vi} from "vitest";
import type Stripe from "stripe";
import {isNativePushPlatform} from "../../functions/src/notification/nativePushPlatform";
import {
  checkoutPaymentClient,
  stripeCustomerSessionService,
} from "../../functions/src/payment/stripe/stripeCustomerSessionService";

describe("mobile push", () => {
  it("shows a visible notification on native apps only", () => {
    expect(["ios", "android", "capacitor"].every(isNativePushPlatform)).toBe(true);
    /* What browsers report as their platform, plus missing values. */
    for (const platform of ["iPhone", "MacIntel", "Linux armv81", "Android", "", undefined, null]) {
      expect(isNativePushPlatform(platform)).toBe(false);
    }
  });
});

describe("mobile saved cards", () => {
  async function componentsFor(client?: "web" | "mobile") {
    const create = vi.fn().mockResolvedValue({client_secret: "cuss_secret"});
    const stripe = {customerSessions: {create}} as unknown as Stripe;
    await stripeCustomerSessionService.createCustomerSession(stripe, {customerId: "cus_1", client});
    return Object.keys(create.mock.calls[0][0].components);
  }

  it("keeps the website on the Payment Element", async () => {
    expect(await componentsFor()).toEqual(["payment_element"]);
    expect(await componentsFor("web")).toEqual(["payment_element"]);
  });

  it("uses the mobile element for the app", async () => {
    expect(await componentsFor("mobile")).toEqual(["mobile_payment_element"]);
  });

  it("treats anything unexpected as the website", () => {
    expect(checkoutPaymentClient({paymentClient: "mobile"})).toBe("mobile");
    for (const data of [undefined, null, {}, {paymentClient: "MOBILE"}, {paymentClient: true}, "mobile"]) {
      expect(checkoutPaymentClient(data)).toBe("web");
    }
  });
});
