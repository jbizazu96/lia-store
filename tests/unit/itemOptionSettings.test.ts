import {describe, expect, it} from "vitest";
import {
  applyItemOptionSetting as serverApply,
  applyItemOptionSettings,
  itemOptionSettings,
  resolveMenuChoices,
  type StoreOptionGroup,
} from "../../functions/src/services/store/optionGroupPolicy";
import {applyItemOptionSetting, defaultItemOptionSetting} from "@/types/optionGroup";

const protein: StoreOptionGroup = {
  id: "protein",
  name: "Choose your protein",
  minSelections: 1,
  maxSelections: 1,
  choices: [
    {id: "goat", name: "Goat", price: 3, available: true},
    {id: "beef", name: "Beef", price: 2, available: true},
    {id: "lamb", name: "Lamb", price: 4, available: true},
    {id: "fish", name: "Fish", price: 2.5, available: true},
    {id: "chicken", name: "Chicken", price: 0, available: true},
  ],
};

const egusi = {protein: {choiceIds: ["goat", "beef", "lamb"], minSelections: 1, maxSelections: 1}};
const potato = {protein: {choiceIds: ["fish", "chicken"], minSelections: 0, maxSelections: 2}};

describe("per-item option settings", () => {
  it("lets two dishes share one group with different choices and rules", () => {
    const [soup] = applyItemOptionSettings([protein], egusi);
    const [potatoes] = applyItemOptionSettings([protein], potato);
    expect(soup.choices.map((choice) => choice.name)).toEqual(["Goat", "Beef", "Lamb"]);
    expect(soup.minSelections).toBe(1);
    expect(potatoes.choices.map((choice) => choice.name)).toEqual(["Fish", "Chicken"]);
    expect(potatoes.minSelections).toBe(0);
    expect(potatoes.maxSelections).toBe(2);
  });

  it("refuses a choice the dish doesn't offer at checkout", () => {
    const groups = applyItemOptionSettings([protein], potato);
    expect(() => resolveMenuChoices("Potatoes", groups, [{groupId: "protein", choiceId: "goat"}])).toThrow("changed");
    expect(resolveMenuChoices("Potatoes", groups, []).choices).toEqual([]);
    const soupGroups = applyItemOptionSettings([protein], egusi);
    expect(() => resolveMenuChoices("Egusi soup", soupGroups, [])).toThrow("Choose your protein");
  });

  it("uses the whole group for items saved before settings existed", () => {
    expect(applyItemOptionSettings([protein], {})).toEqual([protein]);
  });

  it("keeps limits within the choices offered and drops a group with none left", () => {
    expect(serverApply(protein, {choiceIds: ["beef"], minSelections: 3, maxSelections: 5})).toMatchObject({minSelections: 1, maxSelections: 1});
    expect(serverApply(protein, {choiceIds: ["removed"], minSelections: 1, maxSelections: 1})).toBeNull();
  });

  it("matches the store form preview", () => {
    [egusi.protein, potato.protein, {choiceIds: ["beef"], minSelections: 3, maxSelections: 5}, undefined].forEach((setting) => {
      expect(applyItemOptionSetting(protein, setting)).toEqual(serverApply(protein, setting));
    });
    expect(defaultItemOptionSetting(protein)).toEqual({choiceIds: ["goat", "beef", "lamb", "fish", "chicken"], minSelections: 1, maxSelections: 1});
  });

  it("checks what the store sends", () => {
    expect(itemOptionSettings({protein: egusi.protein, other: egusi.protein}, ["protein"])).toEqual({protein: egusi.protein});
    expect(itemOptionSettings(undefined, ["protein"])).toEqual({});
    expect(() => itemOptionSettings({protein: {choiceIds: [], minSelections: 0, maxSelections: 1}}, ["protein"])).toThrow("at least one choice");
    expect(() => itemOptionSettings({protein: {choiceIds: ["goat"], minSelections: 2, maxSelections: 1}}, ["protein"])).toThrow();
    expect(() => itemOptionSettings({protein: {choiceIds: ["goat"], minSelections: 0, maxSelections: 2}}, ["protein"])).toThrow("Up to");
    expect(() => itemOptionSettings({protein: {choiceIds: ["bad id!"], minSelections: 0, maxSelections: 1}}, ["protein"])).toThrow();
  });

  it("charges a dish's own price for a choice and the group's price otherwise", () => {
    const soupSetting = {protein: {choiceIds: ["goat", "beef"], minSelections: 1, maxSelections: 1, prices: {goat: 5, lamb: 9}}};
    const checked = itemOptionSettings(soupSetting, ["protein"]);
    expect(checked.protein.prices).toEqual({goat: 5});
    const [soup] = applyItemOptionSettings([protein], checked);
    expect(soup.choices.map((choice) => choice.price)).toEqual([5, 2]);
    expect(resolveMenuChoices("Egusi soup", [soup], [{groupId: "protein", choiceId: "goat"}]).extraAmount).toBe(500);
    const [plain] = applyItemOptionSettings([protein], egusi);
    expect(resolveMenuChoices("Egusi soup", [plain], [{groupId: "protein", choiceId: "goat"}]).extraAmount).toBe(300);
    expect(applyItemOptionSetting(protein, checked.protein)).toEqual(serverApply(protein, checked.protein));
    expect(() => itemOptionSettings({protein: {...soupSetting.protein, prices: {goat: 101}}}, ["protein"])).toThrow("Extra prices");
    expect(() => itemOptionSettings({protein: {...soupSetting.protein, prices: {goat: -1}}}, ["protein"])).toThrow("Extra prices");
  });
});
