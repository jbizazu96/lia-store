import {describe, expect, it} from "vitest";
import * as web from "@/config/storeKinds";
import * as functions from "../../functions/src/common/storeKinds";

describe("store kinds", () => {
  it("keeps the web and Functions copies identical", () => {
    expect(web.STORE_KINDS).toEqual(functions.STORE_KINDS);
    expect(web.STORE_KIND_CONFIG).toEqual(functions.STORE_KIND_CONFIG);
    expect(web.DEFAULT_STORE_KIND).toBe(functions.DEFAULT_STORE_KIND);
    expect(web.MIN_PREP_TIME_MINUTES).toBe(functions.MIN_PREP_TIME_MINUTES);
    expect(web.MAX_PREP_TIME_MINUTES).toBe(functions.MAX_PREP_TIME_MINUTES);
    expect(web.ALL_BUSINESS_TYPES).toEqual(functions.ALL_BUSINESS_TYPES);
    expect(web.RESTAURANT_AVAILABLE_STOCK).toBe(functions.RESTAURANT_AVAILABLE_STOCK);
    expect(web.MENU_OPTION_LIMITS).toEqual(functions.MENU_OPTION_LIMITS);
  });

  it("treats categories without a kind as grocery categories", () => {
    expect(functions.categoryStoreKinds(undefined)).toEqual(["grocery"]);
    expect(functions.categoryStoreKinds([])).toEqual(["grocery"]);
    expect(functions.categoryStoreKinds(["restaurant", "bakery"])).toEqual(["restaurant"]);
    expect(functions.categoryStoreKinds(["restaurant", "grocery"])).toEqual(["grocery", "restaurant"]);
    expect(web.categoryStoreKinds(["restaurant"])).toEqual(functions.categoryStoreKinds(["restaurant"]));
  });

  it("saves a restaurant yes/no answer as stock", () => {
    expect(functions.restaurantStock(true)).toBe(functions.RESTAURANT_AVAILABLE_STOCK);
    expect(functions.restaurantStock(false)).toBe(0);
  });

  it("treats a missing or unknown kind as grocery", () => {
    expect(functions.resolveStoreKind(undefined)).toBe("grocery");
    expect(functions.resolveStoreKind("bakery")).toBe("grocery");
    expect(functions.resolveStoreKind("restaurant")).toBe("restaurant");
    expect(functions.isStoreKind("")).toBe(false);
  });

  it("limits business types to the store's kind", () => {
    expect(functions.isBusinessTypeAllowed("restaurant", "african_restaurant")).toBe(true);
    expect(functions.isBusinessTypeAllowed("grocery", "african_restaurant")).toBe(false);
    expect(functions.isBusinessTypeAllowed("grocery", "grocery")).toBe(true);
    expect(functions.isBusinessTypeAllowed("restaurant", "grocery")).toBe(false);
    expect(functions.isBusinessTypeAllowed("restaurant", "mexican_restaurant")).toBe(true);
    expect(functions.isBusinessTypeAllowed("grocery", "mexican_restaurant")).toBe(false);
  });

  it("keeps every business type the settings page accepted before kinds", () => {
    const previous = ["grocery", "market", "specialty_food", "international_grocery", "asian_market", "latin_market", "convenience_store", "specialty_retail", "restaurant", "bakery", "pharmacy_health", "african_grocery", "african_restaurant", "home_based", "african_market", "other"];
    expect(functions.ALL_BUSINESS_TYPES).toEqual(expect.arrayContaining(previous));
  });

  it("accepts whole-minute prep times between 5 and 120", () => {
    expect(functions.normalizePrepTimeMinutes(20)).toBe(20);
    expect(functions.normalizePrepTimeMinutes("45")).toBe(45);
    expect(functions.normalizePrepTimeMinutes(4)).toBeNull();
    expect(functions.normalizePrepTimeMinutes(121)).toBeNull();
    expect(functions.normalizePrepTimeMinutes(12.5)).toBeNull();
    expect(functions.normalizePrepTimeMinutes("")).toBeNull();
    expect(functions.normalizePrepTimeMinutes(null)).toBeNull();
  });

  it("starts restaurants at a 20 minute prep time with a food permit", () => {
    expect(functions.STORE_KIND_CONFIG.restaurant.defaultPrepTimeMinutes).toBe(20);
    expect(functions.STORE_KIND_CONFIG.restaurant.requiresFoodPermit).toBe(true);
    expect(functions.STORE_KIND_CONFIG.grocery.requiresFoodPermit).toBe(false);
  });
});

describe("store application policy food permit", async () => {
  const {parseStoreApplicationPolicy} = await import("../../functions/src/admin/storeApplicationPolicy");

  it("requires a restaurant food permit until an admin turns it off", () => {
    expect(parseStoreApplicationPolicy({}).requiredDocuments.foodPermit).toBe(true);
    expect(parseStoreApplicationPolicy({requiredDocuments: {foodPermit: false}}).requiredDocuments.foodPermit).toBe(false);
    expect(parseStoreApplicationPolicy({requiredDocuments: {foodPermit: "no"}}).requiredDocuments.foodPermit).toBe(true);
  });
});
