import {describe, expect, it} from "vitest";
import {orderStages, orderStageTimes, orderSteps} from "../../shared/order/customerOrder";
import type {Order, OrderStatus} from "../../shared/types/order";

const at = (minute: number) => new Date(2027, 0, 1, 17, minute);
const order = (status: OrderStatus, reached: [OrderStatus, number][], fulfillmentType: Order["fulfillmentType"] = "delivery") =>
  ({status, fulfillmentType, createdAt: at(0), statusHistory: reached.map(([name, minute]) => ({status: name, timestamp: at(minute)}))}) as Order;

describe("an order's four stops", () => {
  it("keeps the first time of each stop it reached", () => {
    const way = order("out_for_delivery", [["pending", 1], ["accepted", 5], ["preparing", 8], ["ready_for_pickup", 20], ["out_for_delivery", 25]]);
    expect(orderStages(way).current).toBe(2);
    expect(orderStageTimes(way)).toEqual([at(0), at(5), at(25), null]);
  });

  it("counts ready as its own stop only for a pickup", () => {
    const history: [OrderStatus, number][] = [["accepted", 5], ["ready_for_pickup", 20]];
    expect(orderStageTimes(order("ready_for_pickup", history))).toEqual([at(0), at(5), null, null]);
    expect(orderStageTimes(order("ready_for_pickup", history, "pickup"))).toEqual([at(0), at(5), at(20), null]);
  });

  it("shows no time that wasn't kept", () => {
    expect(orderStageTimes(order("completed", [["completed", 40]]))).toEqual([at(0), null, null, at(40)]);
  });

  it("keeps only the steps that happened when it is cancelled", () => {
    expect(orderSteps(order("cancelled", [["pending", 0], ["accepted", 5], ["cancelled", 9]])).map(({title}) => title)).toEqual(["Order sent", "Accepted by the store", "Cancelled"]);
  });
});
