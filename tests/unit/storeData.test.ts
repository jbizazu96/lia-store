import {beforeEach, describe, expect, it, vi} from "vitest";

const auth = vi.hoisted(() => ({currentUser: {uid: "a"} as {uid: string} | null}));
vi.mock("@/lib/firebase", () => ({auth}));

import {forgetStoreData, lastStoreData, loadStoreData} from "@/services/store/storeData";

/* A request that answers when the test says so. */
function request() {
  let answer: (value: string) => void = () => {};
  const load = vi.fn(() => new Promise<string>((resolve) => {answer = resolve;}));
  return {load, answer: (value: string) => answer(value)};
}

describe("what store pages loaded last", () => {
  beforeEach(() => {
    vi.useRealTimers();
    auth.currentUser = {uid: "a"};
    forgetStoreData();
  });

  it("asks once when a page opens on something already on its way", async () => {
    const {load, answer} = request();
    const both = [loadStoreData("orders", load), loadStoreData("orders", load)];
    answer("new");
    expect(await Promise.all(both)).toEqual(["new", "new"]);
    expect(await loadStoreData("orders", load)).toBe("new");
    expect(load).toHaveBeenCalledTimes(1);
  });

  it("asks again for something older, and shows it meanwhile", async () => {
    vi.useFakeTimers();
    await loadStoreData("orders", async () => "old");
    vi.advanceTimersByTime(11_000);
    expect(lastStoreData("orders")).toBe("old");
    expect(await loadStoreData("orders", async () => "new")).toBe("new");
    expect(lastStoreData("orders")).toBe("new");
  });

  it("asks again at once when fresh data is needed", async () => {
    await loadStoreData("orders", async () => "old");
    expect(await loadStoreData("orders", async () => "new", true)).toBe("new");
  });

  it("never keeps an answer from before a change", async () => {
    const early = request();
    const before = loadStoreData("orders", early.load);
    forgetStoreData();
    early.answer("old");
    await before;
    expect(lastStoreData("orders")).toBeNull();
  });

  it("never lets a slow older answer replace a newer one", async () => {
    const slow = request();
    const older = loadStoreData("orders", slow.load);
    await loadStoreData("orders", async () => "new", true);
    slow.answer("old");
    await older;
    expect(lastStoreData("orders")).toBe("new");
  });

  it("never shows one account's data to another", async () => {
    const slow = request();
    await loadStoreData("orders", async () => "a's orders");
    const late = loadStoreData("earnings", slow.load);
    auth.currentUser = {uid: "b"};
    expect(lastStoreData("orders")).toBeNull();
    slow.answer("a's earnings");
    await late;
    expect(lastStoreData("earnings")).toBeNull();
  });

  it("asks again after a failure", async () => {
    await expect(loadStoreData("orders", async () => {throw new Error("no");})).rejects.toThrow("no");
    expect(await loadStoreData("orders", async () => "new")).toBe("new");
  });
});
