import {describe, expect, it} from "vitest";
import {describeStoreDelivery} from "@shared/delivery/storeDelivery";
import {
  initialMenuSelections,
  missingRequiredGroups,
  pickedMenuChoices,
  toggleMenuChoice,
} from "@shared/product/menuSelections";
import {isCustomerVisibleProduct, mapProductDocument} from "@shared/product/productMapper";
import {mapStoreDocument} from "@shared/store/publicStore";
import type {MarketplacePricingBootstrap, ZoneAccessType} from "@shared/types/marketplacePricing";
import type {MenuOptionGroup} from "@shared/types/optionGroup";
import type {Product} from "@shared/types/product";
import type {Store} from "@shared/types/store";
import {normalizeSearchTerm} from "@shared/utils/searchTerm";
import {homeCategories, nextMoment, notEnded, outsideDates, promotionRows, salesNear, salesPlace, storeHighlights, storePicks, storePictures} from "@/utils/home";
import {linkTarget} from "@/utils/links";
import {menuSections} from "@/utils/restaurant";
import {suggestionRows} from "@/utils/suggestions";
import {sortStores, splitStores, stockNote, storeHours, storeTypeLabel} from "@/utils/stores";

function pricing(zoneAccessType: ZoneAccessType, allowed = true): MarketplacePricingBootstrap {
  const policy = {
    maxRadiusMiles: 10, baseDeliveryFeeCents: 300, baseDistanceMiles: 2, costPerMileCents: 100,
    peakSurchargeEnabled: false, peakSurchargeCents: 0, freeDeliveryMinimumCents: 5000,
    serviceFeeRate: 0.1, minimumServiceFeeCents: 100, maximumServiceFeeCents: 500,
  };
  return {
    policy,
    orderDeliveryPolicy: {minutesPerMile: 2, defaultPreparationMinutes: 5},
    byStoreId: {s: {policy, decision: {zoneAccessType, allowed}, pickupDecision: null, storePickupEnabled: false}},
  } as unknown as MarketplacePricingBootstrap;
}

describe("store delivery", () => {
  it("prices by distance", () => {
    expect(describeStoreDelivery("s", 5, pricing("same_home_zone")))
      .toEqual({distanceMiles: 5, deliveryFee: 6, estimatedTime: "15 min", canDeliver: true});
  });

  it("is free on a first order, but not farther", () => {
    const first = {...pricing("same_home_zone"), firstOrderFreeDelivery: true};
    expect(describeStoreDelivery("s", 5, first)).toMatchObject({deliveryFee: 0, canDeliver: true});
    expect(describeStoreDelivery("s", 11, first).canDeliver).toBe(false);
  });

  it("refuses stores that are too far or outside the zone", () => {
    expect(describeStoreDelivery("s", 11, pricing("same_home_zone")).canDeliver).toBe(false);
    expect(describeStoreDelivery("s", 1, pricing("same_home_zone", false)).canDeliver).toBe(false);
  });

  it("lets an order zone go past the distance limit, at full price", () => {
    expect(describeStoreDelivery("s", 20, pricing("customer_order_zone")))
      .toMatchObject({canDeliver: true, deliveryFee: 21});
  });

  it("lists nearby stores first and unreachable stores last", () => {
    const stores = ["far", "unknown", "near", "mid"].map((id) => ({id}) as Store);
    const delivery = (distanceMiles: number, canDeliver = true) =>
      ({distanceMiles, canDeliver, deliveryFee: 0, estimatedTime: ""});
    const deliveries = new Map([
      ["far", delivery(30, false)], ["near", delivery(1)], ["mid", delivery(4)],
    ]);
    expect(sortStores(stores, deliveries).map(({id}) => id)).toEqual(["near", "mid", "unknown", "far"]);
  });
});

describe("menu choices", () => {
  const choice = (id: string, price = 0, available = true) => ({id, name: id, price, available});
  const protein: MenuOptionGroup = {
    id: "protein", name: "Protein", minSelections: 1, maxSelections: 1,
    choices: [choice("fish", 2), choice("beef"), choice("goat", 1, false)],
  };
  const sides: MenuOptionGroup = {
    id: "sides", name: "Sides", minSelections: 0, maxSelections: 2,
    choices: [choice("rice"), choice("fufu", 1), choice("salad")],
  };

  it("swaps a single pick and stops at the limit", () => {
    let picks = toggleMenuChoice(protein, {}, "fish");
    picks = toggleMenuChoice(protein, picks, "beef");
    expect(picks.protein).toEqual(["beef"]);
    for (const id of ["salad", "rice", "fufu"]) picks = toggleMenuChoice(sides, picks, id);
    expect(picks.sides).toEqual(["salad", "rice"]);
    expect(pickedMenuChoices([protein, sides], picks).map(({name}) => name)).toEqual(["beef", "rice", "salad"]);
  });

  it("asks only when there is a real choice", () => {
    expect(missingRequiredGroups([protein, sides], {})).toEqual([protein]);
    expect(initialMenuSelections([protein])).toEqual({});
    expect(initialMenuSelections([{...protein, choices: [choice("fish"), choice("goat", 1, false)]}]))
      .toEqual({protein: ["fish"]});
  });
});

describe("catalog", () => {
  it("hides products that are off sale or whose photo isn't ready", () => {
    const visible = (data: object) => isCustomerVisibleProduct(mapProductDocument("p", data));
    expect(visible({imageStatus: "ready"})).toBe(true);
    expect(visible({imageStatus: "processing"})).toBe(false);
    expect(visible({isAvailable: false, imageStatus: "ready"})).toBe(false);
  });

  it("searches without accents or punctuation", () => {
    expect(normalizeSearchTerm("  Immaculée's  GAÏ! ")).toBe("immaculee s gai");
  });

  it("opens only promotion links this app has", () => {
    expect(linkTarget("/store/abc")).toBe("/store/abc");
    expect(linkTarget("/product/p1/")).toBe("/product/p1");
    expect(linkTarget("/search")).toBe("/search");
    for (const path of [null, "", "/admin", "/store/a/../b", "https://x.com/store/a"]) {
      expect(linkTarget(path)).toBeNull();
    }
  });
});

describe("Home", () => {
  const product = (id: string, more: object = {}) => ({
    id, name: id, price: 5, stock: 3, isAvailable: true, imageStatus: "ready", imageUrl: `${id}.webp`, ...more,
  }) as Product;
  const category = (id: string, products: Product[], productCount = products.length) =>
    ({id, name: id, iconUrl: "", freshnessEligible: false, products, productCount});
  const market = {
    store: {id: "market"} as Store,
    categories: [category("oil", [product("palm")]), category("produce", [product("okra"), product("yam")], 9)],
  };
  const kitchen = {
    store: {id: "kitchen", storeKind: "restaurant"} as Store,
    categories: [
      category("meals", [product("egusi"), product("gone", {stock: 0}), product("attieke")]),
      category("produce", [product("salad")]),
    ],
  };

  it("joins the same category of several stores, fullest first", () => {
    const joined = homeCategories([market, kitchen]);
    expect(joined.map(({id}) => id)).toEqual(["produce", "meals", "oil"]);
    expect(joined[0].stores.map(({store}) => store.id)).toEqual(["market", "kitchen"]);
    expect(joined[0].imageUrl).toBe("okra.webp");
  });

  it("mixes categories in a store's row and leaves out what is sold out", () => {
    expect(storeHighlights({...market, onSale: []}).map(({id}) => id)).toEqual(["palm", "okra", "yam"]);
    expect(storeHighlights({...kitchen, onSale: []}).map(({id}) => id)).toEqual(["egusi", "salad", "attieke"]);
  });

  it("gives every store its own products in a random order that a refresh keeps", () => {
    const picks = (seed: string, catalogs = [market, kitchen]) =>
      storePicks(catalogs, seed).map(({products}) => products.map(({id}) => id));
    expect(picks("a").map((ids) => [...ids].sort())).toEqual([["okra", "palm", "yam"], ["attieke", "egusi", "salad"]]);
    expect(picks("a")).toEqual(picks("a"));
    const orders = new Set(Array.from({length: 20}, (_, seed) => picks(String(seed))[0].join()));
    expect(orders.size).toBeGreaterThan(3);
    expect(picks("a", [{store: market.store, categories: []}])).toEqual([]);
  });

  it("shows a picture once in the banner and long names last", () => {
    const long = product("a very long name for one product");
    const store = {...market, categories: [category("oil", [long, product("palm"), product("twin", {imageUrl: "palm.webp"})])]};
    expect(storePicks([store], "a")[0].products.map(({id}) => id)).toEqual(["palm", long.id]);
  });

  it("keeps stores that can't deliver here apart, once it knows", () => {
    const [near, far, unknown] = ["near", "far", "unknown"].map((id) => ({...market.store, id}));
    const delivery = (canDeliver: boolean) => ({distanceMiles: 1, deliveryFee: 1, estimatedTime: "9 min", canDeliver});
    const deliveries = new Map([["near", delivery(true)], ["far", delivery(false)]]);
    expect(splitStores([near, far, unknown], deliveries)).toEqual({near: [near, unknown], far: [far]});
    expect(splitStores([far], new Map())).toEqual({near: [far], far: []});
  });

  it("shows the store's banner first, then its products", () => {
    const categories = [category("oil", ["palm", "yam", "okra", "rice", "fish", "salt", "milk"].map((id) => product(id)))];
    const store = {...market.store, bannerUrl: "banner.webp"};
    const pictures = storePictures(store, categories);
    expect(pictures[0]).toBe("banner.webp");
    expect(new Set(pictures).size).toBe(6);
    expect(storePictures(store, categories)).toEqual(pictures);
    expect(storePictures(store, [])).toEqual(["banner.webp"]);
  });

  it("says what is ordered most only when it has every dish", () => {
    const dishes = [product("rice", {soldCount: 2}), product("soup", {soldCount: 9}), product("salad", {featured: true})];
    const menu = (productCount: number) =>
      menuSections([{...category("meals", dishes), productCount}, {...category("new", []), productCount: 1}]);
    expect(menu(3).map(({title}) => title)).toEqual(["Featured", "meals"]);
    const [featured, ordered, meals] = menuSections([{...category("meals", dishes), productCount: 3}]);
    expect(featured.products.map(({id}) => id)).toEqual(["salad"]);
    expect(ordered.products.map(({id}) => id)).toEqual(["soup", "rice"]);
    expect(meals.more).toBeUndefined();
    expect(menu(12).at(-1)?.more).toEqual({categoryId: "meals", count: 12});
  });

  it("keeps a store's kind and cuisine from the database", () => {
    const store = mapStoreDocument("s", {storeKind: "restaurant", cuisineType: "west_african"});
    expect(storeTypeLabel(store)).toBe("West African");
    expect(storeTypeLabel(mapStoreDocument("s", {}))).toBe("Grocery");
  });

  it("tells customers when there is a lot or only a little left", () => {
    expect([0, 1, 5, 6, 20, 21].map((stock) => stockNote(stock)?.text))
      .toEqual([undefined, "Only 1 left", "Only 5 left", undefined, undefined, "Many in stock"]);
  });

  it("says when a store is open in a few words", () => {
    const day = new Date().toLocaleDateString("en-US", {weekday: "long"});
    const hours = (open: string, close: string, isClosed = false) =>
      storeHours({isOpen: true, schedule: [{day, open, close, isClosed}]});
    expect(hours("00:00", "23:59")).toBe("Open until 11:59 PM");
    expect(hours("00:00", "23:59", true)).toBe("Closed today");
    expect(storeHours({isOpen: false})).toBe("Closed");
  });
});

describe("where promotions go on Home", () => {
  const promotions = ["a", "b", "c", "d", "e", "f", "g"].map((id) => ({id})) as Parameters<typeof promotionRows>[0];
  const placed = (count: number, perRow: number, stores: number) => {
    const {first, between, last} = promotionRows(promotions.slice(0, count), perRow, stores);
    const names = (row: typeof first) => row.map(({id}) => id).join("");
    return {first: names(first), between: [...between].map(([store, row]) => `${store}:${names(row)}`), last: last.map(names)};
  };
  it("fills a row, then goes lower on the page", () => {
    expect(placed(0, 3, 5)).toEqual({first: "", between: [], last: []});
    expect(placed(3, 3, 5)).toEqual({first: "abc", between: [], last: []});
    expect(placed(7, 3, 5)).toEqual({first: "abc", between: ["1:def", "3:g"], last: []});
    expect(placed(7, 2, 3)).toEqual({first: "ab", between: ["1:cd"], last: ["ef", "g"]});
    expect(placed(4, 3, 1)).toEqual({first: "abc", between: [], last: ["d"]});
  });
});

describe("promotions that end", () => {
  const promotion = (id: string, endsAt: string | null) => ({id, endsAt}) as Parameters<typeof notEnded>[0][number];
  const all = [promotion("a", null), promotion("b", "2027-01-01T00:00:00Z"), promotion("c", "2027-02-01T00:00:00Z")];
  const ends = all.map(({endsAt}) => endsAt);
  it("disappear at that moment, and the next end is known", () => {
    const end = Date.parse("2027-01-01T00:00:00Z");
    expect(nextMoment(ends, end - 1)).toBe(end);
    expect(notEnded(all, end - 1)).toHaveLength(3);
    expect(notEnded(all, end).map(({id}) => id)).toEqual(["a", "c"]);
    expect(nextMoment(ends, end)).toBe(Date.parse("2027-02-01T00:00:00Z"));
    expect(nextMoment([null], end)).toBeUndefined();
  });
});

describe("stores with dates on the top card", () => {
  it("show from their start until their end", () => {
    const start = "2027-01-05T15:00:00Z";
    const end = "2027-01-12T15:00:00Z";
    const dates = {both: {startsAt: start, endsAt: end}, later: {startsAt: end, endsAt: null}, until: {startsAt: null, endsAt: start}};
    expect(outsideDates(dates, Date.parse(start) - 1)).toEqual(["both", "later"]);
    expect(outsideDates(dates, Date.parse(start))).toEqual(["later", "until"]);
    expect(outsideDates(dates, Date.parse(end))).toEqual(["both", "until"]);
  });
});

describe("suggestions below a product", () => {
  const item = (id: string, category: string, more: object = {}) =>
    ({id, category, price: 5, stock: 10, isAvailable: true, imageStatus: "ready", ...more}) as Product;
  const sale = {promotion: {type: "discount", discountPercentage: 10}};
  const group = (id: string, products: Product[], productCount = products.length) =>
    ({id, name: id.toUpperCase(), iconUrl: "", products, productCount}) as unknown as Parameters<typeof suggestionRows>[1][number];
  const rows = (product: Product, categories: Parameters<typeof suggestionRows>[1]) =>
    suggestionRows(product, categories).map(({title, products}) => `${title}: ${products.map(({id}) => id).join(" ")}`);
  const [a1, a2, a3, gone] = [item("a1", "a"), item("a2", "a"), item("a3", "a"), item("gone", "a", {stock: 0})];
  const [b1, b2, b3] = ["b1", "b2", "b3"].map((id) => item(id, "b"));
  const [c1, c2] = ["c1", "c2"].map((id) => item(id, "c"));

  it("start with the same category and never repeat a product", () => {
    expect(rows(a1, [group("a", [a1, a2, gone, a3]), group("b", [b1, b2, b3], 9), group("c", [c1, c2])]))
      .toEqual(["More in A: a2 a3", "B: b1 b2 b3", "More from this store: c1 c2"]);
  });
  it("show what is on sale", () => {
    const [s1, s2] = [item("s1", "b", sale), item("s2", "c", sale)];
    const bogo = item("bogo", "c", {promotion: {type: "bogo"}});
    expect(rows(a1, [group("a", [a1, a2, a3]), group("b", [s1, b1]), group("c", [s2, c1, bogo])]))
      .toEqual(["More in A: a2 a3", "On sale at this store: s1 s2 bogo", "More from this store: b1 c1"]);
  });
  it("show a sale product the categories' samples don't have", () => {
    const [s1, s2] = [item("s1", "b", sale), item("s2", "b", sale)];
    expect(suggestionRows(a1, [group("a", [a1, a2, a3])], [s1, s2])[1].products).toEqual([s1, s2]);
  });
  it("leave out a row with one product", () => {
    expect(rows(a1, [group("a", [a1, a2])])).toEqual([]);
    expect(rows(a1, [group("a", [a1, a2]), group("b", [b1])])).toEqual(["More from this store: b1 a2"]);
  });
});

describe("sales near the customer", () => {
  const onSale = (id: string, storeId: string, extra: Partial<Product> = {}) => ({
    id, storeId, name: id, price: 10, stock: 5, isAvailable: true, imageStatus: "ready",
    promotion: {type: "discount", discountPercentage: 20}, ...extra,
  }) as Product;
  const catalog = (id: string, products: Product[]) => ({store: {id, name: id} as Store, categories: [], onSale: products});

  it("are one card for each store, without what is sold out or over", () => {
    const over = {type: "discount", discountPercentage: 20, endsAt: "2020-01-01T00:00:00.000Z"} as Product["promotion"];
    const found = salesNear([
      catalog("a", [onSale("a1", "a"), onSale("a2", "a"), onSale("a3", "a", {stock: 0})]),
      catalog("b", [onSale("b1", "b"), onSale("b2", "b", {promotion: over})]),
      catalog("c", []),
    ]);
    expect(found.map(({store, products}) => `${store.id}: ${products.map(({id}) => id).join(" ")}`)).toEqual(["a: a1 a2", "b: b1"]);
  });

  it("come after two or three stores, not beside promotions", () => {
    const place = (stores: number, promotions: number) =>
      salesPlace(stores, promotionRows(Array.from({length: promotions}, (_, id) => ({id})) as never, 1, stores));
    expect([place(5, 1), place(5, 3), place(3, 1), place(2, 1)]).toEqual([2, 2, 2, 1]);
    /* The second row of promotions is after the second store. */
    expect(place(2, 2)).toBe(0);
    expect(place(0, 1)).toBe(-1);
  });

  it("show three products and say what the store takes off", () => {
    const more = {promotion: {type: "discount", discountPercentage: 35} as Product["promotion"]};
    const free = {promotion: {type: "bogo"} as Product["promotion"]};
    const card = (...products: Product[]) => salesNear([catalog("a", products)])[0];
    expect(card(...["1", "2", "3", "4"].map((id) => onSale(id, "a")))).toMatchObject({offer: "20% Off", products: [{id: "1"}, {id: "2"}, {id: "3"}]});
    expect(card(onSale("1", "a"), onSale("2", "a", more)).offer).toBe("Up to 35% Off");
    expect(card(onSale("1", "a", free)).offer).toBe("Buy 1, get 1 free");
    expect(card(onSale("1", "a", free), onSale("2", "a")).offer).toBe("On sale");
  });

  it("come first on a restaurant's menu", () => {
    expect(menuSections([], [onSale("a1", "a")])).toMatchObject([{title: "On sale", rail: true}]);
    expect(menuSections([], [])).toEqual([]);
  });
});
