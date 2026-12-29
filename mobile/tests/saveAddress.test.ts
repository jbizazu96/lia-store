import {beforeEach, describe, expect, it, vi} from "vitest";

const {callFunction} = vi.hoisted(() => ({callFunction: vi.fn()}));
vi.mock("@react-native-firebase/auth", () => ({}));
vi.mock("@/lib/firebase", () => ({auth: {}, callFunction, errorCode: () => "", errorMessage: () => ""}));
vi.mock("@/services/cart", () => ({}));
vi.mock("@/services/push", () => ({}));

import {saveDefaultAddress} from "@/services/account";

const address = {street: "12 Main St", city: "Cedar Rapids", state: "IA", zip: "52404"};

describe("saveDefaultAddress", () => {
  beforeEach(() => callFunction.mockReset());

  it("says when the building wasn't found, so the customer is asked", async () => {
    callFunction.mockResolvedValue({buildingNotFound: true});
    expect(await saveDefaultAddress(address, true)).toBe(false);
    expect(callFunction).toHaveBeenCalledWith("saveCustomerDefaultAddress", {...address, askFirst: true});
  });

  it("is saved otherwise", async () => {
    callFunction.mockResolvedValue({defaultAddress: address});
    expect(await saveDefaultAddress(address, false)).toBe(true);
  });
});
