import {describe, expect, it} from "vitest";
import {shortOrderNumber, ticketCustomerName, ticketItemCount, ticketItemSize, ticketTime} from "@/utils/orderTicket";

describe("the ticket in the bag", () => {
  it("shortens the order number", () => {
    expect(shortOrderNumber("LIA-1798746840000-7KQ2MX")).toBe("7KQ2MX");
    expect(shortOrderNumber("Unavailable")).toBe("Unavailable");
  });

  it("shows only the first letter of the last name", () => {
    expect(ticketCustomerName(" Sarah  Miller ")).toBe("Sarah M.");
    expect(ticketCustomerName("Ana maria de souza")).toBe("Ana S.");
    expect(ticketCustomerName("Sarah")).toBe("Sarah");
    expect(ticketCustomerName(undefined)).toBe("Customer");
  });

  it("counts every unit", () => {
    expect(ticketItemCount([{quantity: 2}, {quantity: 6}])).toBe("8 items in total");
    expect(ticketItemCount([{quantity: 1}])).toBe("1 item in total");
  });

  it("shows a size only when there is one", () => {
    expect(ticketItemSize({size: {value: 10, unit: "lb"}})).toBe("10 lb");
    expect(ticketItemSize({size: null})).toBe("");
    expect(ticketItemSize({size: {value: 0, unit: "lb"}})).toBe("");
  });

  it("says when the order is wanted, in the store's time", () => {
    const order = {
      fulfillmentTiming: "scheduled" as const,
      scheduling: {timing: "scheduled" as const, windowStart: new Date("2027-01-01T01:30:00Z"), windowEnd: new Date("2027-01-01T02:00:00Z"), timezone: "America/Chicago"},
    };
    expect(ticketTime(order, new Date("2026-12-31T18:00:00Z"))).toBe("Today, 7:30 – 8:00 PM");
    expect(ticketTime(order, new Date("2026-12-30T18:00:00Z"))).toBe("Thu, Dec 31, 7:30 – 8:00 PM");
    expect(ticketTime({fulfillmentTiming: "asap"})).toBe("As soon as possible");
  });
});
