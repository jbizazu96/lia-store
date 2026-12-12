import {describe, expect, it} from "vitest";
import {
  itemMenuOptions,
  resolveMenuChoices,
  storedItemMenuOptions,
} from "../../functions/src/services/store/optionGroupPolicy";
import {legacyItemMenuOptions, mapItemMenuOptions, type OptionGroup} from "@/types/optionGroup";

let counter = 0;
const newId = () => `new${counter++}`;

/* The saved group: names only. */
const proteinGroup: OptionGroup = {
  id: "protein",
  name: "Choose your protein",
  minSelections: 1,
  maxSelections: 1,
  choices: ["goat", "beef", "lamb", "fish", "chicken"].map((id) => ({id, name: id[0].toUpperCase() + id.slice(1), price: 0, available: true})),
};

const egusi = [{id: "protein", name: "Choose your protein", minSelections: 1, maxSelections: 1, choices: [
  {id: "goat", name: "Goat", price: 3},
  {id: "beef", name: "Beef", price: 2},
  {id: "lamb", name: "Lamb", price: 4},
]}];
const potato = [{id: "protein", name: "Choose your protein", minSelections: 0, maxSelections: 2, choices: [
  {id: "fish", name: "Fish", price: 2.5},
  {id: "chicken", name: "Chicken", price: 1},
  {name: "Snail", price: 6},
]}];

describe("item-owned menu options", () => {
  it("keeps each dish's own choices, prices, and rule", () => {
    const soup = itemMenuOptions(egusi, newId);
    const potatoes = itemMenuOptions(potato, newId);
    expect(soup[0].choices.map((choice) => choice.name)).toEqual(["Goat", "Beef", "Lamb"]);
    expect(potatoes[0].choices.map((choice) => choice.name)).toEqual(["Fish", "Chicken", "Snail"]);
    expect(potatoes[0].choices[2].id).toMatch(/^new/);
    expect(soup[0].minSelections).toBe(1);
    expect(potatoes[0].minSelections).toBe(0);
  });

  it("prices checkout from the dish's own copy, never the group", () => {
    const soup = storedItemMenuOptions(itemMenuOptions(egusi, newId));
    expect(resolveMenuChoices("Egusi soup", soup, [{groupId: "protein", choiceId: "goat"}]).extraAmount).toBe(300);
    const potatoes = storedItemMenuOptions(itemMenuOptions(potato, newId));
    expect(() => resolveMenuChoices("Potatoes", potatoes, [{groupId: "protein", choiceId: "goat"}])).toThrow();
    expect(resolveMenuChoices("Potatoes", potatoes, [{groupId: "protein", choiceId: "fish"}, {groupId: "protein", choiceId: "chicken"}]).extraAmount).toBe(350);
  });

  it("rejects bad options from the browser", () => {
    expect(itemMenuOptions(undefined, newId)).toEqual([]);
    expect(() => itemMenuOptions([{...egusi[0], choices: []}], newId)).toThrow();
    expect(() => itemMenuOptions([{...egusi[0], choices: [{name: "Goat", price: 101}]}], newId)).toThrow("Extra prices");
    expect(() => itemMenuOptions([{...egusi[0], choices: [{name: "Goat", price: 1}, {name: "goat", price: 2}]}], newId)).toThrow();
    expect(() => itemMenuOptions([egusi[0], egusi[0]], newId)).toThrow();
    expect(() => itemMenuOptions([{...egusi[0], id: "bad id!"}], newId)).toThrow();
    expect(() => itemMenuOptions([{...egusi[0], minSelections: 2, maxSelections: 1}], newId)).toThrow();
  });

  it("reads saved copies defensively on both sides", () => {
    expect(storedItemMenuOptions([{id: "protein", name: "P", minSelections: 5, maxSelections: 9, choices: [{id: "a", name: "A", price: 1}]}])[0])
      .toMatchObject({minSelections: 1, maxSelections: 1});
    expect(storedItemMenuOptions("nope")).toEqual([]);
    expect(mapItemMenuOptions(undefined)).toBeUndefined();
    expect(mapItemMenuOptions(egusi)?.[0].choices.map((choice) => choice.price)).toEqual([3, 2, 4]);
  });

  it("converts an older dish from the group it pointed at, once", () => {
    const converted = legacyItemMenuOptions(["protein"], [proteinGroup], {protein: {choiceIds: ["fish", "chicken"], minSelections: 0, maxSelections: 2, prices: {fish: 2}}});
    expect(converted).toEqual([{id: "protein", name: "Choose your protein", minSelections: 0, maxSelections: 2, choices: [
      {id: "fish", name: "Fish", price: 2},
      {id: "chicken", name: "Chicken", price: 0},
    ]}]);
    expect(legacyItemMenuOptions(["gone"], [proteinGroup], {})).toEqual([]);
  });
});
