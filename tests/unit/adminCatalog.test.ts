import {describe, expect, it} from "vitest";
import type {AdminCategory} from "@/types/adminCatalog";
import type {ProductTaxClassification} from "@/types/productTaxClassification";
import {categoryTaxSummary, codeFromName, defaultTaxTypeFor, pictureProblem} from "@/utils/adminCatalog";

const type = (id: string, isActive = true): ProductTaxClassification => ({id, name: id.toUpperCase(), description: "", stripeTaxCode: "txcd_40040000", isActive, requiresStoreConfirmation: false});
const category = (allowedTaxCategoryIds: string[]): AdminCategory => ({id: "snacks", name: "Snacks", iconUrl: "", freshnessEligible: false, defaultTaxCategoryId: null, allowedTaxCategoryIds});

describe("admin catalog", () => {
  it("makes codes the server accepts", () => {
    expect(codeFromName("Crème & Drinks!", 80)).toBe("creme-drinks");
    expect(codeFromName("abcd efgh", 5)).toBe("abcd");
    expect(codeFromName("!!!", 20)).toBe("");
  });
  it("says how a category gets its tax type, ignoring types that are off", () => {
    const types = [type("a"), type("b"), type("c", false)];
    expect(categoryTaxSummary(category(["a", "c"]), types)).toBe("Tax type: A");
    expect(categoryTaxSummary(category(["a", "b"]), types)).toBe("Stores choose from 2 tax types");
    expect(categoryTaxSummary(category(["c"]), types)).toBeNull();
  });
  it("always keeps a default that is still allowed", () => {
    expect(defaultTaxTypeFor(["a", "b"], "b")).toBe("b");
    expect(defaultTaxTypeFor(["a"], "b")).toBe("a");
    expect(defaultTaxTypeFor([], "b")).toBeNull();
  });
  it("checks a picture before uploading it", () => {
    expect(pictureProblem({type: "image/png", size: 1000})).toBe("");
    expect(pictureProblem({type: "image/gif", size: 1000})).toContain("JPG");
    expect(pictureProblem({type: "image/png", size: 4 * 1024 * 1024})).toContain("3 MB");
  });
});
