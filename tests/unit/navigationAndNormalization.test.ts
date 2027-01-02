import {describe, expect, it} from "vitest";
import {normalizeUsStateCode} from "../../functions/src/common/usStateCodes";
import {
  isCustomerPath,
  customerDestination,
} from "@/services/navigation/customerRoutes";
import {
  customerNotificationPath,
  toSafeLiaPath,
} from "@/services/notification/notificationDeepLink";

describe("US state normalization", () => {
  it("normalizes valid two-letter state codes", () => {
    expect(normalizeUsStateCode(" ia ")).toBe("IA");
    expect(normalizeUsStateCode("dc")).toBe("DC");
  });

  it("rejects names and invalid state codes", () => {
    expect(normalizeUsStateCode("Iowa")).toBeNull();
    expect(normalizeUsStateCode("XX")).toBeNull();
  });
});

describe("pages a customer may be sent to", () => {
  it.each(["/home", "/checkout/payment-result", "/orders/order-1", "/product/product-1", "/store/store-1", "/store/store-1/category/rice", "/legal/refund-policy"])("allows %s", (path) => {
    expect(isCustomerPath(path)).toBe(true);
  });

  it.each(["/admin", "/driver/dashboard", "/store/dashboard", "//evil.example", "/orders/a/b"])("blocks %s", (path) => {
    expect(isCustomerPath(path)).toBe(false);
    expect(customerDestination(path)).toBe("/home");
  });

  it("preserves safe query and hash values", () => {
    expect(customerDestination("/search?q=rice#results")).toBe("/search?q=rice#results");
  });

  it("opens the chat of a support reply", () => {
    expect(customerDestination("/contact-support?chat=r1")).toBe("/contact-support?chat=r1");
  });

  it("preserves Stripe return parameters on the payment-result route", () => {
    expect(customerDestination(
      "/checkout/payment-result?orderId=order-1&checkoutSessionId=session-1",
    )).toBe("/checkout/payment-result?orderId=order-1&checkoutSessionId=session-1");
  });
});

describe("notification deep links", () => {
  it("prefers the structured order ID for old malformed links", () => {
    expect(customerNotificationPath("/orders/order-1/order-1", "order-1"))
      .toBe("/orders/order-1");
  });

  it("rejects an unsafe structured order ID", () => {
    expect(customerNotificationPath("/orders", "../admin")).toBe("/orders");
  });

  it("converts the LIA custom scheme to an internal path", () => {
    expect(toSafeLiaPath("lia://orders/order-1")).toBe("/orders/order-1");
  });

  it("rejects unrelated external origins", () => {
    expect(toSafeLiaPath("https://example.com/admin")).toBeNull();
  });
});
