import {describe, expect, it} from "vitest";
import type {Order} from "@/types/order";
import {applyLiveOrders} from "@/utils/storeOrderPage";

function order(id: string, minute: number, extra: Partial<Order> = {}): Order {
  return {id, status: "pending", createdAt: new Date(2026, 0, 1, 12, minute), ...extra} as Order;
}

describe("applyLiveOrders", () => {
  it("updates an order in place and keeps its financial summary", () => {
    const storeFinancials = {netStoreEarning: 10} as Order["storeFinancials"];
    const result = applyLiveOrders([order("a", 5, {storeFinancials})], [order("a", 5, {status: "accepted"})], true);
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({status: "accepted", storeFinancials});
  });

  it("puts new orders at the top of the first page", () => {
    const result = applyLiveOrders([order("a", 5)], [order("b", 6), order("c", 7)], true);
    expect(result.map(({id}) => id)).toEqual(["c", "b", "a"]);
  });

  it("does not pull older live orders forward from later pages", () => {
    expect(applyLiveOrders([order("a", 5)], [order("old", 1)], true).map(({id}) => id)).toEqual(["a"]);
  });

  it("never adds new orders to later pages", () => {
    expect(applyLiveOrders([order("a", 5)], [order("new", 9)], false).map(({id}) => id)).toEqual(["a"]);
  });

  it("shows the first live order when the page is empty", () => {
    expect(applyLiveOrders([], [order("a", 1)], true).map(({id}) => id)).toEqual(["a"]);
  });
});
