import {describe, expect, it} from "vitest";
import {deliveryAddressLine, foundBuilding} from "../../functions/src/common/deliveryAddress";

describe("delivery address", () => {
  it("keeps the house and apartment number the customer typed", () => {
    expect(deliveryAddressLine({street: "12 MAIN ST APT 4 ", city: "CEDAR RAPIDS", state: "IA", zip: "52404"}))
      .toBe("12 MAIN ST APT 4, CEDAR RAPIDS, IA 52404");
  });

  it("knows a building from only a street", () => {
    expect(foundBuilding({address_components: [{types: ["street_number"]}, {types: ["route"]}]})).toBe(true);
    expect(foundBuilding({address_components: [{types: ["premise"]}]})).toBe(true);
    expect(foundBuilding({address_components: [{types: ["route"]}, {types: ["locality", "political"]}]})).toBe(false);
    expect(foundBuilding(null)).toBe(false);
  });
});
