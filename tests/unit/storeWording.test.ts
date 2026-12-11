import {describe, expect, it} from "vitest";
import {storeWordingFor} from "@/config/storeWording";

describe("store dashboard wording", () => {
  it("keeps the original dashboard text for grocery stores", () => {
    const wording = storeWordingFor("grocery");
    expect(wording.catalog).toBe("Products");
    expect(wording.Business).toBe("Store");
    expect(wording.outOfStock).toBe("Out of Stock");
    expect(wording.stockQuantity).toBe("Stock Quantity");
    expect(wording.showsBrand).toBe(true);
  });

  it("treats stores without a kind as grocery", () => {
    expect(storeWordingFor(undefined)).toBe(storeWordingFor("grocery"));
    expect(storeWordingFor("unknown")).toBe(storeWordingFor("grocery"));
  });

  it("uses menu wording for restaurants", () => {
    const wording = storeWordingFor("restaurant");
    expect(wording.catalog).toBe("Menu");
    expect(wording.ItemsTitle).toBe("Menu Items");
    expect(wording.Business).toBe("Restaurant");
    expect(wording.showsBrand).toBe(false);
  });

  it("never shows grocery words to restaurants", () => {
    const text = Object.values(storeWordingFor("restaurant"))
      .filter((value): value is string => typeof value === "string")
      .join(" ");
    expect(text).not.toMatch(/\b(products?|stores?|stock|inventory|grocer\w*|retail|merchandise)\b/i);
  });
});
