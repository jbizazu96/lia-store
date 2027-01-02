import {describe, expect, it} from "vitest";
import {cityName} from "@/utils/cityName";

describe("cityName", () => {
  it("softens capitals and leaves other names alone", () => {
    expect(cityName("CEDAR RAPIDS")).toBe("Cedar Rapids");
    expect(cityName("WINSTON-SALEM")).toBe("Winston-Salem");
    expect(cityName("McAllen")).toBe("McAllen");
    expect(cityName("")).toBe("");
  });
});
