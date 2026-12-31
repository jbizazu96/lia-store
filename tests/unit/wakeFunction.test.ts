import {afterEach, beforeEach, expect, it, vi} from "vitest";

vi.mock("@/lib/firebase", () => ({auth: {currentUser: null}}));

const MINUTES = 60_000;
const ask = vi.fn(() => Promise.reject(new Error("The browser reports it as failed.")));

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  ask.mockClear();
  vi.stubGlobal("fetch", ask);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("wakes the published group, without sending a real call", async () => {
  const {wakeFunction} = await import("@/lib/serverFunctions");
  wakeFunction("getOwnedStoreProductImages", 10 * MINUTES);
  expect(ask).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/\/storeGallery$/), {method: "OPTIONS"});
});

it("does not wake the same function again while it is awake", async () => {
  const {wakeFunction} = await import("@/lib/serverFunctions");
  wakeFunction("updateOrderStatus", 10 * MINUTES);
  vi.advanceTimersByTime(9 * MINUTES);
  wakeFunction("updateOrderStatus", 10 * MINUTES);
  expect(ask).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(2 * MINUTES);
  wakeFunction("updateOrderStatus", 10 * MINUTES);
  expect(ask).toHaveBeenCalledTimes(2);
});
