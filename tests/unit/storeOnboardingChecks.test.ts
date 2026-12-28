import {describe, expect, it} from "vitest";
import {STORE_KIND_CONFIG} from "@/config/storeKinds";
import {DEFAULT_STORE_SCHEDULE} from "@/types/storeOnboarding";
import {agreementStepErrors, ownerStepErrors, storeStepErrors} from "@/utils/storeOnboardingChecks";

const address = {address: "1 Main St", city: "Iowa City", state: "IA", zip: "52240"};
const owner = {firstName: "Ada", lastName: "Obi", email: "ada@example.com", phone: "(319) 555 - 0100", ...address};
const business = {businessType: "grocery", registeredName: "Ada LLC", ein: "", businessStructure: "llc"};
const store = {name: "Ada Market", email: "shop@example.com", phone: "3195550100", description: "Fresh food", cuisineType: "", defaultPrepTimeMinutes: "", ...address};

describe("store onboarding checks", () => {
  it("accepts a complete owner page without an EIN", () => {
    expect(ownerStepErrors(owner, business, false)).toEqual({});
  });

  it("names every empty owner field", () => {
    const empty = {firstName: " ", lastName: "", email: "", phone: "", address: "", city: "", state: "", zip: ""};
    const errors = ownerStepErrors(empty, {businessType: "", registeredName: "", ein: "", businessStructure: ""}, true);
    expect(Object.keys(errors)).toHaveLength(12);
  });

  it("asks a restaurant, but not a store, for food type and preparation time", () => {
    expect(storeStepErrors(store, DEFAULT_STORE_SCHEDULE, STORE_KIND_CONFIG.grocery, [])).toEqual({});
    expect(Object.keys(storeStepErrors(store, DEFAULT_STORE_SCHEDULE, STORE_KIND_CONFIG.restaurant, []))).toEqual(["cuisineType", "defaultPrepTimeMinutes"]);
    expect(storeStepErrors({...store, cuisineType: "other", defaultPrepTimeMinutes: "121"}, DEFAULT_STORE_SCHEDULE, STORE_KIND_CONFIG.restaurant, [])).toHaveProperty("defaultPrepTimeMinutes");
  });

  it("reports missing photos and unusable hours", () => {
    const closed = DEFAULT_STORE_SCHEDULE.map((day) => ({...day, isClosed: true}));
    expect(Object.keys(storeStepErrors(store, closed, STORE_KIND_CONFIG.grocery, ["logo", "front"]))).toEqual(["logo", "front", "schedule"]);
  });

  it("needs the tick and the owner's own name, ignoring capitals", () => {
    expect(agreementStepErrors(true, " ada obi ", "Ada Obi")).toEqual({});
    expect(Object.keys(agreementStepErrors(false, "Someone Else", "Ada Obi"))).toEqual(["agreed", "representativeName"]);
  });
});
