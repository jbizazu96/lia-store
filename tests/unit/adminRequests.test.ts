import {describe, expect, it} from "vitest";
import type {AdminRequestListItem} from "@/types/adminWorkspace";
import {nextRequest, requestAddress, requestName, requestsAddress, requestStatus, requestsView, requestWish} from "@/utils/adminRequests";

const request = (changes: Partial<AdminRequestListItem>): AdminRequestListItem => ({type: "support", id: "q1", status: "open", date: null, reason: "payments", ownerType: "store", name: "Sample Market", message: "Where is my money?", orderNumber: "", handledBy: "", number: null, ...changes});

describe("requests", () => {
  it("keeps the filters in the address, and ignores unknown ones", () => {
    const view = requestsView(new URLSearchParams("type=refund&view=answered"));
    expect(view).toEqual({type: "refund", view: "answered"});
    expect(requestsView(new URLSearchParams(requestsAddress(view).split("?")[1]))).toEqual(view);
    expect(requestsAddress(requestsView(new URLSearchParams("type=other&view=x")))).toBe("/requests");
    expect(requestAddress({type: "refund", id: "r1"}, view)).toBe("/requests/refund/r1?view=answered&type=refund");
    /* The history holds only support. */
    expect(requestsAddress(requestsView(new URLSearchParams("view=history&type=refund")))).toBe("/requests?view=history");
  });

  it("says who asks for what", () => {
    expect(requestWish(request({}))).toBe("Where is my money?");
    expect(requestWish(request({type: "refund", reason: "incorrect_items", message: ""}))).toBe("Wants money back: wrong items");
    expect(requestWish(request({type: "deletion", reason: "created_by_mistake"}))).toBe("Wants to delete the account: created by mistake");
    expect(requestName(request({type: "deletion", name: "", ownerType: "driver"}))).toBe("Driver account");
    expect(requestName(request({type: "deletion", name: "", status: "completed"}))).toBe("Deleted account");
  });

  it("names how each kind stands", () => {
    const label = (type: AdminRequestListItem["type"], status: string) => requestStatus({type, status}).label;
    expect([label("support", "in_review"), label("support", "responded"), label("support", "resolved"), label("refund", "approved"), label("deletion", "failed")]).toEqual(["Waiting for you", "Answered", "Done", "Approved", "Didn’t finish"]);
  });

  it("goes on to whoever waits next", () => {
    const line = [request({id: "a"}), request({id: "b", type: "refund"}), request({id: "c"})];
    expect(nextRequest(line, {type: "refund", id: "b"})?.id).toBe("c");
    expect(nextRequest(line, {type: "support", id: "c"})?.id).toBe("a");
    expect(nextRequest(line, {type: "support", id: "answered"})?.id).toBe("a");
    expect(nextRequest(line.slice(0, 1), {type: "support", id: "a"})).toBeNull();
  });
});
