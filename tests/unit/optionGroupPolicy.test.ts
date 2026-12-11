import {describe, expect, it} from "vitest";
import {normalizedOptionGroup} from "../../functions/src/services/store/optionGroupPolicy";
import {optionGroupRule} from "@/types/optionGroup";

let counter = 0;
const newId = () => `new${counter++}`;

const protein = {
  name: "  Choose your   protein ",
  minSelections: 1,
  maxSelections: 1,
  choices: [
    {id: "chicken", name: "Chicken", price: 0, available: true},
    {name: "Beef", price: 2.005, available: true},
    {name: "Goat", price: "3", available: false},
  ],
};

describe("option group rules", () => {
  it("cleans and saves a valid group", () => {
    const group = normalizedOptionGroup(protein, newId);
    expect(group.name).toBe("Choose your protein");
    expect(group.choices.map((choice) => choice.price)).toEqual([0, 2.01, 3]);
    expect(group.choices[0].id).toBe("chicken");
    expect(group.choices[1].id).toMatch(/^new/);
    expect(group.choices[2].available).toBe(false);
  });

  it("rejects impossible pick counts", () => {
    expect(() => normalizedOptionGroup({...protein, minSelections: 2, maxSelections: 1}, newId)).toThrow(/at least/i);
    expect(() => normalizedOptionGroup({...protein, maxSelections: 4}, newId)).toThrow(/3 choices/);
    expect(() => normalizedOptionGroup({...protein, maxSelections: 0}, newId)).toThrow();
  });

  it("rejects missing names, duplicates and bad prices", () => {
    expect(() => normalizedOptionGroup({...protein, name: " "}, newId)).toThrow(/name/);
    expect(() => normalizedOptionGroup({...protein, choices: []}, newId)).toThrow(/at least one choice/);
    expect(() => normalizedOptionGroup({...protein, choices: [{name: "Rice"}, {name: "rice"}]}, newId)).toThrow(/twice/);
    expect(() => normalizedOptionGroup({...protein, choices: [{name: "Lobster", price: 150}]}, newId)).toThrow(/\$100/);
    expect(() => normalizedOptionGroup({...protein, choices: [{name: "Egg", price: -1}]}, newId)).toThrow();
  });

  it("limits choices per group", () => {
    const choices = Array.from({length: 21}, (_, index) => ({name: `Side ${index}`}));
    expect(() => normalizedOptionGroup({...protein, choices}, newId)).toThrow(/20/);
  });

  it("does not reuse a duplicated choice ID", () => {
    const group = normalizedOptionGroup({...protein, choices: [{id: "same", name: "A"}, {id: "same", name: "B"}]}, newId);
    expect(group.choices[0].id).toBe("same");
    expect(group.choices[1].id).not.toBe("same");
  });

  it("describes the rule for owners", () => {
    expect(optionGroupRule({minSelections: 1, maxSelections: 1})).toBe("Required · pick 1");
    expect(optionGroupRule({minSelections: 2, maxSelections: 2})).toBe("Required · pick 2");
    expect(optionGroupRule({minSelections: 0, maxSelections: 3})).toBe("Optional · up to 3");
    expect(optionGroupRule({minSelections: 1, maxSelections: 3})).toBe("Required · pick 1 to 3");
  });
});
