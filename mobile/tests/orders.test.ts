import {afterEach, beforeEach, describe, expect, it, vi} from "vitest";
import {mapOrderData} from "@shared/order/orderMapper";
import type {Order} from "@shared/types/order";

const {callFunction, putFile, flushCart, picker} = vi.hoisted(() => ({
  callFunction: vi.fn(),
  putFile: vi.fn(),
  flushCart: vi.fn(),
  picker: {
    requestCameraPermissionsAsync: vi.fn(),
    launchCameraAsync: vi.fn(),
    launchImageLibraryAsync: vi.fn(),
  },
}));
vi.mock("@/lib/firebase", () => ({callFunction, db: {}, auth: {currentUser: {uid: "ana"}}, errorCode: (error: {code?: string}) => error?.code ?? ""}));
vi.mock("@react-native-firebase/firestore", () => ({}));
vi.mock("@react-native-firebase/storage", () => ({getStorage: vi.fn(), ref: (_: unknown, path: string) => path, putFile}));
vi.mock("expo-image-picker", () => picker);
vi.mock("@/services/cart", () => ({flushCart}));
vi.mock("@/services/account", () => ({AccountError: class extends Error {}}));

import {requestArea, requestRefund} from "@/services/orderHelp";
import {orderAgain} from "@/services/orders";
import {pickPhoto} from "@/services/photo";
import {changeProfilePhoto} from "@/services/profilePhoto";
import {canRequestRefund, orderStages, orderStatusText, orderSteps, refundHeadline, refundNeedsPhoto, refundReasons, refundSteps, scheduledTime} from "@/utils/orders";

const at = (time: string) => ({toDate: () => new Date(time)});
const order = (data: Record<string, unknown>): Order => mapOrderData("o1", {
  createdAt: at("2026-12-28T18:00:00Z"), statusHistory: [], ...data,
});

describe("saved orders", () => {
  it("reads Firestore times from either Firebase library", () => {
    const mapped = order({statusHistory: [{status: "accepted", timestamp: at("2026-12-28T18:05:00Z")}]});
    expect(mapped.createdAt.toISOString()).toBe("2026-12-28T18:00:00.000Z");
    expect(mapped.statusHistory?.[0].timestamp.toISOString()).toBe("2026-12-28T18:05:00.000Z");
    expect(mapped).toMatchObject({fulfillmentType: "delivery", fulfillmentTiming: "asap"});
  });
});

describe("order progress", () => {
  it("shows the current step and leaves out delivery for pickup", () => {
    const steps = orderSteps(order({status: "ready_for_pickup", fulfillmentType: "pickup"}));
    expect(steps.map(({title}) => title)).not.toContain("On the way");
    expect(steps.filter(({done}) => done)).toHaveLength(3);
    expect(steps.find(({current}) => current)?.title).toBe("Ready for pickup");
    expect(steps.at(-1)).toMatchObject({title: "Picked up", done: false});
  });

  it("finishes every step when delivered", () => {
    const steps = orderSteps(order({status: "completed"}));
    expect(steps.every(({done, current}) => done && !current)).toBe(true);
  });

  it("names the part an order is in", () => {
    const stage = (status: string, fulfillmentType = "delivery") => {
      const {titles, current} = orderStages(order({status, fulfillmentType}));
      return titles[current];
    };
    expect(["pending", "accepted", "ready_for_pickup", "out_for_delivery", "completed"].map((status) => stage(status)))
      .toEqual(["Sent", "Preparing", "Preparing", "On the way", "Delivered"]);
    expect(stage("ready_for_pickup", "pickup")).toBe("Ready");
  });

  it("says when an order arrived only if we know", () => {
    const history = [{status: "completed", timestamp: at("2026-12-28T19:00:00Z")}];
    expect(orderStatusText(order({status: "completed", statusHistory: history}))).toContain("Dec 28");
    expect(orderStatusText(order({status: "completed"}))).toBe("Your order arrived.");
    expect(orderStatusText(order({status: "cancelled", cancellationReason: " Closed early. "}))).toBe("Closed early.");
  });

  it("keeps only what happened before a cancellation", () => {
    const steps = orderSteps(order({
      status: "cancelled",
      statusHistory: [
        {status: "pending", timestamp: at("2026-12-28T18:00:00Z")},
        {status: "cancelled", timestamp: at("2026-12-28T18:10:00Z")},
      ],
    }));
    expect(steps).toMatchObject([{title: "Order sent", done: true}, {title: "Cancelled", bad: true}]);
  });

  it("shows a scheduled time in the store's timezone", () => {
    const text = scheduledTime(order({
      fulfillmentTiming: "scheduled",
      scheduling: {
        timing: "scheduled", timezone: "America/Chicago",
        windowStart: at("2026-12-29T02:00:00Z"), windowEnd: at("2026-12-29T02:30:00Z"),
      },
    }));
    expect(text.replace(/\u202f/g, " ")).toBe("Mon, Dec 28, 8:00 PM – 8:30 PM");
    expect(scheduledTime(order({}))).toBe("");
  });
});

describe("refunds", () => {
  it("offers only the reasons the server accepts", () => {
    const reasons = (data: Record<string, unknown>) => refundReasons(order(data)).map(([reason]) => reason);
    expect(reasons({status: "cancelled"})).toEqual(["delivery_failed"]);
    expect(reasons({status: "cancelled", fulfillmentType: "pickup"})).toEqual(["pickup_failed"]);
    expect(reasons({status: "completed", fulfillmentType: "pickup"})).not.toContain("delivery_failed");
    expect(canRequestRefund(order({status: "preparing"}))).toBe(false);
    expect(refundNeedsPhoto("damaged_items")).toBe(true);
    expect(refundNeedsPhoto("missing_items")).toBe(false);
  });

  it("says first what happened to a request", () => {
    const headline = (status: string, refundStatus: string | null = null) => refundHeadline({status, refundStatus});
    expect(headline("pending_review")).toBe("We're reviewing your request");
    expect(headline("approved")).toBe("Your refund is approved");
    expect(headline("approved", "completed")).toBe("You got your refund");
    expect(headline("rejected")).toBe("Your refund wasn't approved");
  });

  it("shows how far a request is", () => {
    const claim = {status: "pending_review", createdAt: null, decisionAt: null, refundStatus: null, refundCompletedAt: null};
    expect(refundSteps(claim).find(({current}) => current)?.title).toBe("LIA reviews your request");
    expect(refundSteps({...claim, status: "approved", refundStatus: "pending"}).find(({current}) => current)?.title).toBe("Refunded");
    expect(refundSteps({...claim, status: "rejected"}).at(-1)).toMatchObject({title: "Not approved", bad: true});
    expect(refundSteps({...claim, status: "approved", refundStatus: "completed"}).every(({done}) => done)).toBe(true);
  });

  describe("with a photo", () => {
    beforeEach(() => {
      vi.clearAllMocks();
      callFunction.mockResolvedValue({uploadId: "u1", storagePath: "users/ana/photo.jpg"});
      vi.spyOn(console, "warn").mockImplementation(() => undefined);
    });
    const photo = {uri: "file:///p.jpg", contentType: "image/jpeg", size: 1000};

    it("uploads it to the reserved place before sending the request", async () => {
      await requestRefund("o1", "damaged_items", " Broken ", photo);
      expect(putFile).toHaveBeenCalledWith("users/ana/photo.jpg", photo.uri, expect.objectContaining({
        contentType: "image/jpeg",
        customMetadata: expect.objectContaining({customerId: "ana", orderId: "o1", evidenceUploadId: "u1"}),
      }));
      expect(callFunction).toHaveBeenLastCalledWith("createCustomerRefundClaim", {
        orderId: "o1", reason: "damaged_items", description: "Broken", evidenceUploadId: "u1",
      });
    });

    it("sends nothing when the upload fails", async () => {
      putFile.mockRejectedValueOnce(new Error("denied"));
      await expect(requestRefund("o1", "damaged_items", "Broken", photo)).rejects.toThrow("couldn't upload");
      expect(callFunction).toHaveBeenCalledTimes(1);
    });

    it("accepts only photos the server accepts", async () => {
      const picks = (asset: object | null) => picker.launchImageLibraryAsync.mockResolvedValueOnce({assets: asset && [asset]});
      picks(null);
      expect(await pickPhoto("library")).toBeNull();
      picks({uri: "a", mimeType: "image/gif", fileSize: 5});
      await expect(pickPhoto("library")).rejects.toThrow("JPEG");
      picks({uri: "a", mimeType: "image/png", fileSize: 11 * 1024 * 1024});
      await expect(pickPhoto("library")).rejects.toThrow("10 MB");
      picker.requestCameraPermissionsAsync.mockResolvedValueOnce({granted: false});
      await expect(pickPhoto("camera")).rejects.toThrow("Allow LIA");
    });
  });
});

describe("ordering again", () => {
  it("saves the current cart first, so it can't overwrite the new one", async () => {
    const calls: string[] = [];
    flushCart.mockImplementation(async () => void calls.push("flush"));
    callFunction.mockImplementation(async (name: string) => { calls.push(name); return {items: []}; });
    await orderAgain("o1");
    expect(calls).toEqual(["flush", "repeatCustomerOrder"]);
  });
});

describe("the profile photo", () => {
  const photo = {uri: "file:///me.jpg", contentType: "image/jpeg", size: 5};
  const save = async () => {
    const saving = changeProfilePhoto(photo);
    saving.catch(() => undefined);
    await vi.runAllTimersAsync();
    return saving;
  };

  beforeEach(() => {
    vi.useFakeTimers();
    callFunction.mockReset();
    putFile.mockReset();
    callFunction.mockResolvedValueOnce({imageId: "1-a", originalPath: "users/ana/me.jpg"});
  });
  afterEach(() => void vi.useRealTimers());

  it("is uploaded to the reserved place, then waits until it is ready", async () => {
    callFunction
      .mockResolvedValueOnce({profileImageStatus: "processing"})
      .mockResolvedValueOnce({profileImageStatus: "ready"});
    await save();
    expect(putFile).toHaveBeenCalledWith("users/ana/me.jpg", photo.uri, expect.objectContaining({
      customMetadata: {userId: "ana", imageId: "1-a", processingType: "customer-profile-image-original"},
    }));
    expect(callFunction).toHaveBeenCalledTimes(3);
  });

  it("says when it couldn't be used, or takes too long", async () => {
    callFunction.mockResolvedValueOnce({profileImageStatus: "failed"});
    await expect(save()).rejects.toThrow("choose another");
    callFunction
      .mockResolvedValueOnce({imageId: "1-a", originalPath: "users/ana/me.jpg"})
      .mockResolvedValue({profileImageStatus: "processing"});
    await expect(save()).rejects.toThrow("longer than usual");
  });
});

it("asks for another area, at most three times a day", async () => {
  callFunction.mockReset();
  await requestArea({address: " 1 Main St, Marion, IA ", storeCity: " Iowa City "});
  expect(callFunction).toHaveBeenCalledWith(
    "createCustomerOrderZoneRequest", {customerAddress: "1 Main St, Marion, IA", storeCity: "Iowa City"});
  callFunction.mockRejectedValueOnce(Object.assign(new Error(), {code: "functions/resource-exhausted"}));
  await expect(requestArea({address: "1 Main St", storeCity: "Marion"})).rejects.toThrow("tomorrow");
});
