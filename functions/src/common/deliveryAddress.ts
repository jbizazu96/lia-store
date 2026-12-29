/*
 * How LIA writes a delivery address, and whether Google found the building.
 * Drivers get this text, so it keeps every word the customer typed: Google's
 * own version drops the house number when it only finds the street.
 */
export function deliveryAddressLine({street, city, state, zip}: {
  street: string;
  city: string;
  state: string;
  zip: string;
}): string {
  return `${street.trim()}, ${city.trim()}, ${state.trim()} ${zip.trim()}`;
}

const BUILDING_PARTS = ["street_number", "premise"];

/* False when Google only knows the street or the town. */
export function foundBuilding(result: {
  address_components?: {types?: string[]}[];
} | null | undefined): boolean {
  return (result?.address_components ?? [])
    .some(({types}) => types?.some((type) => BUILDING_PARTS.includes(type)));
}
