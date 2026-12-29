import {describe, expect, it} from "vitest";
import type {AdminOrderListItem} from "@/types/adminWorkspace";
import {adminOrderStatus, formatCents, matchesOrderSearch, openOrderIssues, scheduledWindowLabel, sentenceLabel} from "@/utils/adminOrders";

const order: AdminOrderListItem = {
  id: "abc", orderNumber: "LIA-1-XYZ", status: "ready_for_pickup", createdAt: null,
  storeName: "Sample Market", customerName: "Ada Example", totalAmount: 1234, currency: "usd",
  paymentStatus: "paid", driverName: null, shipdayStatus: null, exceptions: [],
  fulfillmentType: "delivery", fulfillmentTiming: "asap",
  scheduledWindowStart: null, scheduledWindowEnd: null, fulfillmentTimezone: null,
};

describe("admin orders", () => {
  it("shows earlier delivery steps as the step they belong to", () => {
    expect(adminOrderStatus("delivered")).toBe("completed");
    expect(adminOrderStatus("picked_up")).toBe("out_for_delivery");
    expect(adminOrderStatus("preparing")).toBe("preparing");
  });

  it("does not repeat a cancelled order as a problem", () => {
    expect(openOrderIssues({status: "cancelled", exceptions: ["cancelled"]})).toEqual([]);
    expect(openOrderIssues({status: "preparing", exceptions: ["cancelled", "delayed_pickup"]})).toEqual(["Delivery cancelled", "Late pickup"]);
  });

  it("formats cents and saved values", () => {
    expect(formatCents(123456)).toBe("$1,234.56");
    expect(sentenceLabel("in_review")).toBe("In review");
  });

  it("shows the chosen window in the store's time zone", () => {
    expect(scheduledWindowLabel(order)).toBeNull();
    const label = scheduledWindowLabel({
      ...order, fulfillmentTiming: "scheduled", fulfillmentTimezone: "America/Chicago",
      scheduledWindowStart: "2026-08-31T15:00:00.000Z", scheduledWindowEnd: "2026-08-31T16:00:00.000Z",
    });
    expect(label).toMatch(/Mon, Aug 31.*10:00\sAM – 11:00\sAM CDT/);
  });

  it("searches number, customer, store and driver", () => {
    expect(matchesOrderSearch(order, " xyz ")).toBe(true);
    expect(matchesOrderSearch(order, "ada")).toBe(true);
    expect(matchesOrderSearch(order, "nobody")).toBe(false);
    expect(matchesOrderSearch(order, "")).toBe(true);
  });
});
