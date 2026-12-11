import {describe, expect, it} from "vitest";
import {
  MenuChoiceError,
  cartLineId as serverCartLineId,
  menuChoiceSelections,
  menuSpecialInstructions,
  resolveMenuChoices,
  storedOptionGroup,
  type StoreOptionGroup,
} from "../../functions/src/services/store/optionGroupPolicy";
import {
  cartLineId,
  choicesExtraPrice,
  hasBlockedRequiredGroup,
  mapMenuOptionGroups,
} from "@/types/optionGroup";

const protein: StoreOptionGroup = {
  id: "protein",
  name: "Choose your protein",
  minSelections: 1,
  maxSelections: 1,
  choices: [
    {id: "chicken", name: "Chicken", price: 0, available: true},
    {id: "beef", name: "Beef", price: 2, available: true},
    {id: "goat", name: "Goat", price: 3.5, available: false},
  ],
};

const sides: StoreOptionGroup = {
  id: "sides",
  name: "Choose 2 sides",
  minSelections: 2,
  maxSelections: 2,
  choices: [
    {id: "rice", name: "Rice", price: 0, available: true},
    {id: "plantain", name: "Plantain", price: 1.25, available: true},
    {id: "beans", name: "Beans", price: 0, available: true},
  ],
};

const extras: StoreOptionGroup = {
  id: "extras",
  name: "Add extras",
  minSelections: 0,
  maxSelections: 3,
  choices: [
    {id: "egg", name: "Egg", price: 1, available: true},
    {id: "pepper", name: "Pepper sauce", price: 0.5, available: true},
  ],
};

const groups = [protein, sides, extras];

function failure(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(MenuChoiceError);
    return (error as Error).message;
  }
  throw new Error("Expected a MenuChoiceError.");
}

describe("checkout choice pricing", () => {
  it("prices picks from the saved groups, in the restaurant's order", () => {
    const result = resolveMenuChoices("Jollof", groups, [
      {groupId: "extras", choiceId: "pepper"},
      {groupId: "sides", choiceId: "plantain"},
      {groupId: "protein", choiceId: "beef"},
      {groupId: "sides", choiceId: "rice"},
    ]);
    expect(result.extraAmount).toBe(200 + 125 + 50);
    expect(result.choices.map((choice) => choice.choiceId)).toEqual(["beef", "rice", "plantain", "pepper"]);
    expect(result.choices[0]).toEqual({
      groupId: "protein", choiceId: "beef", groupName: "Choose your protein", name: "Beef", priceAmount: 200,
    });
  });

  it("allows an item with no groups and no picks", () => {
    expect(resolveMenuChoices("Water", [], [])).toEqual({choices: [], extraAmount: 0});
  });

  it("refuses missing required picks", () => {
    expect(failure(() => resolveMenuChoices("Jollof", groups, [
      {groupId: "protein", choiceId: "beef"},
      {groupId: "sides", choiceId: "rice"},
    ]))).toContain("Choose 2 sides");
  });

  it("refuses too many picks", () => {
    expect(failure(() => resolveMenuChoices("Jollof", groups, [
      {groupId: "protein", choiceId: "beef"},
      {groupId: "protein", choiceId: "chicken"},
      {groupId: "sides", choiceId: "rice"},
      {groupId: "sides", choiceId: "beans"},
    ]))).toContain("Too many");
  });

  it("refuses sold-out choices and choices that no longer exist", () => {
    expect(failure(() => resolveMenuChoices("Jollof", [protein], [{groupId: "protein", choiceId: "goat"}]))).toContain("sold out");
    expect(failure(() => resolveMenuChoices("Jollof", [protein], [{groupId: "protein", choiceId: "lamb"}]))).toContain("changed");
    expect(failure(() => resolveMenuChoices("Jollof", [protein], [
      {groupId: "protein", choiceId: "beef"},
      {groupId: "other", choiceId: "beef"},
    ]))).toContain("changed");
  });

  it("checks the shape of what the browser sends", () => {
    expect(menuChoiceSelections(undefined)).toEqual([]);
    expect(menuChoiceSelections([{groupId: "protein", choiceId: "beef", price: 0}])).toEqual([{groupId: "protein", choiceId: "beef"}]);
    failure(() => menuChoiceSelections("beef"));
    failure(() => menuChoiceSelections([{groupId: "bad id!", choiceId: "beef"}]));
    failure(() => menuChoiceSelections([{groupId: "protein", choiceId: "beef"}, {groupId: "protein", choiceId: "beef"}]));
  });

  it("trims notes and caps their length", () => {
    expect(menuSpecialInstructions("  no   onions ")).toBe("no onions");
    expect(menuSpecialInstructions(undefined)).toBe("");
    failure(() => menuSpecialInstructions("x".repeat(201)));
    failure(() => menuSpecialInstructions(5));
  });

  it("reads stored groups defensively", () => {
    const group = storedOptionGroup("g1", {name: "Sauce", choices: [{id: "a", name: "Hot", price: -4}, {name: "No id"}], maxSelections: "x"});
    expect(group).toEqual({
      id: "g1", name: "Sauce", minSelections: 0, maxSelections: 1,
      choices: [{id: "a", name: "Hot", price: 0, available: true}],
    });
  });
});

describe("cart lines", () => {
  it("keeps the product ID for items without choices or a note", () => {
    expect(cartLineId("prod1", [])).toBe("prod1");
    expect(cartLineId("prod1", [], "   ")).toBe("prod1");
  });

  it("gives different choices different keys, in any pick order", () => {
    const beef = cartLineId("prod1", [{groupId: "protein", choiceId: "beef"}, {groupId: "sides", choiceId: "rice"}]);
    const sameBeef = cartLineId("prod1", [{groupId: "sides", choiceId: "rice"}, {groupId: "protein", choiceId: "beef"}]);
    const chicken = cartLineId("prod1", [{groupId: "protein", choiceId: "chicken"}, {groupId: "sides", choiceId: "rice"}]);
    expect(beef).toBe(sameBeef);
    expect(beef).not.toBe(chicken);
    expect(cartLineId("prod1", [], "no onions")).not.toBe("prod1");
    expect(beef).toMatch(/^prod1--[a-z0-9]+$/);
  });

  it("matches the server's key exactly", () => {
    const cases: Array<[string, Array<{groupId: string; choiceId: string}>, string]> = [
      ["prod1", [], ""],
      ["prod1", [{groupId: "protein", choiceId: "beef"}], ""],
      ["abcDEF123", [{groupId: "sides", choiceId: "rice"}, {groupId: "sides", choiceId: "beans"}], "Extra Spicy"],
      ["p", [], "note only"],
    ];
    cases.forEach(([productId, choices, note]) => {
      expect(cartLineId(productId, choices, note)).toBe(serverCartLineId(productId, choices, note));
    });
  });

  it("adds choice prices in cents", () => {
    expect(choicesExtraPrice([{price: 0.1}, {price: 0.2}])).toBe(0.3);
    expect(choicesExtraPrice([])).toBe(0);
  });
});

describe("customer item options", () => {
  it("reads the public copy defensively", () => {
    expect(mapMenuOptionGroups(undefined)).toEqual([]);
    expect(mapMenuOptionGroups([
      {id: "g", name: "", minSelections: 1, maxSelections: 1, choices: [{id: "c", name: "Rice", price: "2"}, {name: "x"}]},
      {id: "empty", choices: []},
      "junk",
    ])).toEqual([
      {id: "g", name: "Options", minSelections: 1, maxSelections: 1, choices: [{id: "c", name: "Rice", price: 0, available: true}]},
    ]);
  });

  it("treats an item as sold out when a required group can't be filled", () => {
    expect(hasBlockedRequiredGroup(groups)).toBe(false);
    expect(hasBlockedRequiredGroup([{...protein, choices: protein.choices.map((choice) => ({...choice, available: false}))}])).toBe(true);
    expect(hasBlockedRequiredGroup([{...sides, choices: sides.choices.map((choice, index) => ({...choice, available: index === 0}))}])).toBe(true);
    expect(hasBlockedRequiredGroup([{...extras, choices: extras.choices.map((choice) => ({...choice, available: false}))}])).toBe(false);
  });
});
