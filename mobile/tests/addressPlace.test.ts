import {describe, expect, it} from "vitest";
import {addressSearch} from "@/utils/addressPlace";

const empty = {street: "", city: "", state: "", zip: ""};

describe("addressSearch", () => {
  it("waits for a town with its state, or a ZIP code", () => {
    expect(addressSearch({...empty, street: "12 Main St"})).toBeNull();
    expect(addressSearch({...empty, city: "Cedar Rapids"})).toBeNull();
    expect(addressSearch({...empty, zip: "524"})).toBeNull();
    expect(addressSearch({...empty, zip: "52404"})).toEqual({building: null, area: "52404, USA"});
    expect(addressSearch({...empty, city: "Cedar Rapids", state: "Iowa"})).toEqual({building: null, area: "Cedar Rapids, IA, USA"});
  });

  it("looks for the building once there is a street", () => {
    expect(addressSearch({street: " 12 Main St ", city: "Cedar Rapids", state: "ia", zip: "52404-1234"}))
      .toEqual({building: "12 Main St, Cedar Rapids, IA 52404, USA", area: "Cedar Rapids, IA 52404, USA"});
  });
});
