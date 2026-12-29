import {readFileSync} from "node:fs";
import {describe, expect, it} from "vitest";
import {needsDeliveryChecks} from "../../shared/order/deliveryChecks";

describe("delivery checks", () => {
  const statuses = ["pending", "accepted", "preparing", "ready_for_pickup", "out_for_delivery", "completed", "cancelled"];

  it("runs only from ready until delivered", () => {
    expect(statuses.filter((status) => needsDeliveryChecks({fulfillmentType: "delivery", status})))
      .toEqual(["ready_for_pickup", "out_for_delivery"]);
  });

  it("never runs for a pickup order or before the order is loaded", () => {
    expect(statuses.some((status) => needsDeliveryChecks({fulfillmentType: "pickup", status}))).toBe(false);
    expect(needsDeliveryChecks(null)).toBe(false);
    expect(needsDeliveryChecks(undefined)).toBe(false);
  });

  it("uses the same statuses on the server", () => {
    const list = (path: string) => readFileSync(path, "utf8").match(/CHECKED_STATUSES = (?:new Set\()?(\[[^\]]*\])/)?.[1];
    expect(list("functions/src/callable/refreshDelivery.ts")).toBe(list("shared/order/deliveryChecks.ts"));
  });
});
