import {describe, expect, it} from "vitest";
import {orderStops, orderWords} from "@/utils/orderWords";
import {isLate, timeSince} from "@/utils/waitingTime";

describe("an order in words", () => {
  it("has no driver when the customer collects the order", () => {
    expect(orderStops("delivery")).toContain("out_for_delivery");
    expect(orderStops("pickup")).not.toContain("out_for_delivery");
    expect(orderWords("ready_for_pickup", "pickup").sentence).toBe("Waiting for the customer to collect it");
    expect(orderWords("ready_for_pickup", "delivery").sentence).toBe("Waiting for the driver to pick it up");
    expect(orderWords("completed", "pickup").label).toBe("Collected");
  });
});

describe("how long someone waits", () => {
  const now = new Date("2027-01-10T12:00:00Z");
  it("says it in the largest unit", () => {
    expect(timeSince("2027-01-10T11:59:40Z", now)).toBe("less than a minute");
    expect(timeSince("2027-01-10T11:35:00Z", now)).toBe("25 min");
    expect(timeSince("2027-01-10T11:00:00Z", now)).toBe("1 hour");
    expect(timeSince("2027-01-08T11:00:00Z", now)).toBe("2 days");
  });
  it("says nothing without a date", () => {
    expect(timeSince(null, now)).toBeNull();
    expect(isLate(null, now)).toBe(false);
  });
  it("is late from the third day", () => {
    expect(isLate("2027-01-07T12:00:01Z", now)).toBe(false);
    expect(isLate("2027-01-07T12:00:00Z", now)).toBe(true);
  });
});
