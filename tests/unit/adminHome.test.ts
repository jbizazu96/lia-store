import {expect, it} from "vitest";
import {adminTodos, greeting, ORDER_STEPS} from "@/utils/adminHome";
import {ORDER_STATUS_CONFIG} from "@/config/orderStatus";

const queue = {pendingStoreApplications: 2, pendingDriverApplications: 0, pendingDeletionRequests: 1, failedTransfers: 1, failedRefunds: 0, refundClaims: 3, supportRequests: 1, areaRequests: 1};

it("puts money that didn't move first, and leaves out what is done", () => {
  expect(adminTodos(queue, () => true).map(({id}) => id)).toEqual(["failedTransfers", "refundClaims", "supportRequests", "areaRequests", "pendingStoreApplications", "pendingDeletionRequests"]);
  expect(adminTodos(queue, () => true)[0]).toMatchObject({urgent: true, note: "A store or driver didn’t get their money"});
});

it("shows only what the administrator can open", () => {
  expect(adminTodos(queue, (permission) => permission === "support").map(({id}) => id)).toEqual(["supportRequests"]);
});

it("greets by the time of day", () => {
  expect([3, 4, 11, 12, 17, 18].map(greeting)).toEqual(["Good evening", "Good morning", "Good morning", "Good afternoon", "Good afternoon", "Good evening"]);
});

it("links to statuses the orders page knows", () => {
  ORDER_STEPS.forEach(({status}) => expect(ORDER_STATUS_CONFIG).toHaveProperty(status));
});
