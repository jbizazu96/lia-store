import type {DeliveryZone, DeliveryZoneDraft} from "@/types/deliveryZone";

export const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY",
  "DC", "PR",
];

export const ZONE_TIME_ZONES = [
  {value: "America/New_York", label: "Eastern"},
  {value: "America/Chicago", label: "Central"},
  {value: "America/Denver", label: "Mountain"},
  {value: "America/Phoenix", label: "Arizona"},
  {value: "America/Los_Angeles", label: "Pacific"},
  {value: "America/Anchorage", label: "Alaska"},
  {value: "America/Adak", label: "Aleutian Islands"},
  {value: "Pacific/Honolulu", label: "Hawaii"},
  {value: "America/Puerto_Rico", label: "Puerto Rico"},
];

/** The server's own limit. */
export const MAX_ZONE_MILES = 25;

export function zoneToDraft(zone: DeliveryZone): DeliveryZoneDraft {
  return {
    name: zone.name,
    description: zone.description ?? "",
    primaryStateCode: zone.primaryStateCode,
    timeZone: zone.timeZone,
    maximumRouteMiles: zone.maximumRouteMiles,
    isActive: zone.isActive,
    postalCodes: zone.postalCodes,
    placeIds: zone.placeIds,
  };
}

/** Splits typed ZIP codes. Addresses match on five digits, so a longer ZIP+4 is shortened. */
export function parseZipCodes(text: string): {zipCodes: string[]; invalid: string[]} {
  const zipCodes = new Set<string>();
  const invalid: string[] = [];
  for (const entry of text.split(/[\s,;]+/).filter(Boolean)) {
    if (/^\d{5}(-\d{4})?$/.test(entry)) zipCodes.add(entry.slice(0, 5));
    else invalid.push(entry);
  }
  return {zipCodes: [...zipCodes], invalid};
}

/** A zone finds addresses only through its cities, ZIP codes or place IDs. */
export function zoneHasArea(zone: DeliveryZone): boolean {
  return zone.cities.length + zone.postalCodes.length + zone.placeIds.length > 0;
}

/** Zones whose name, cities, state or ZIP codes contain the text. */
export function searchZones(zones: DeliveryZone[], search: string): DeliveryZone[] {
  const text = search.trim().toLowerCase();
  if (!text) return zones;
  return zones.filter((zone) => zone.name.toLowerCase().includes(text) ||
    zone.primaryStateCode.toLowerCase() === text ||
    zone.cities.some((city) => `${city.name}, ${city.stateCode}`.toLowerCase().includes(text)) ||
    zone.postalCodes.some((zip) => zip.startsWith(text)));
}

const plural = (count: number, one: string, many: string) => `${count.toLocaleString("en-US")} ${count === 1 ? one : many}`;

export function zoneSummary(zone: DeliveryZone): string {
  return [
    plural(zone.cities.length, "city", "cities"),
    zone.postalCodes.length > 0 && plural(zone.postalCodes.length, "ZIP code", "ZIP codes"),
    `up to ${plural(zone.maximumRouteMiles, "mile", "miles")}`,
  ].filter(Boolean).join(" · ");
}
