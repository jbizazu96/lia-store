import {describe, expect, it} from "vitest";
import type {DeliveryZone} from "@/types/deliveryZone";
import {parseZipCodes, searchZones, zoneHasArea, zoneSummary} from "@/utils/deliveryZones";

const zone = (changes: Partial<DeliveryZone> = {}): DeliveryZone => ({
  id: "z1", name: "Iowa City Area", description: null, primaryStateCode: "IA", timeZone: "America/Chicago",
  maximumRouteMiles: 25, isActive: true, cities: [{key: "ia_solon", name: "Solon", stateCode: "IA"}],
  postalCodes: ["52240"], placeIds: [], createdAt: null, updatedAt: null, ...changes,
});

describe("delivery zones", () => {
  it("reads ZIP codes however they are separated", () => {
    expect(parseZipCodes("52240, 52241 52317;52240,\n")).toEqual({zipCodes: ["52240", "52241", "52317"], invalid: []});
  });
  it("shortens ZIP+4 and reports what is not a ZIP code", () => {
    expect(parseZipCodes("52240-1234 5224 abc")).toEqual({zipCodes: ["52240"], invalid: ["5224", "abc"]});
  });
  it("finds a zone by name, city, state or ZIP code", () => {
    const other = zone({id: "z2", name: "Indianapolis", primaryStateCode: "IN", cities: [], postalCodes: []});
    const ids = (text: string) => searchZones([zone(), other], text).map(({id}) => id);
    expect([ids(" iowa "), ids("solon"), ids("522"), ids("in"), ids("")]).toEqual([["z1"], ["z1"], ["z1"], ["z2"], ["z1", "z2"]]);
  });
  it("knows when a zone cannot match any address", () => {
    expect(zoneHasArea(zone({cities: [], postalCodes: []}))).toBe(false);
    expect(zoneHasArea(zone({cities: [], postalCodes: [], placeIds: ["ChIJ1"]}))).toBe(true);
  });
  it("sums up a zone in one line", () => {
    expect(zoneSummary(zone())).toBe("1 city · 1 ZIP code · up to 25 miles");
  });
});
