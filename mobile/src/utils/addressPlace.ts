import {normalizeUsState} from "@shared/utils/usState";

export interface TypedAddress {
  street: string;
  city: string;
  state: string;
  zip: string;
}

/*
 * What to search on the map for a half-typed address: the building once there
 * is a street with a town or ZIP code, and the town around it. Null until
 * there is enough to go on.
 */
export function addressSearch({street, city, state, zip}: TypedAddress): {building: string | null; area: string} | null {
  const usState = normalizeUsState(state);
  const zipCode = /^\d{5}/.exec(zip.trim())?.[0];
  const town = city.trim();
  if (!zipCode && !(usState && town.length > 1)) return null;
  const area = [town, [usState, zipCode].filter(Boolean).join(" "), "USA"].filter(Boolean).join(", ");
  return {building: street.trim().length > 2 ? `${street.trim()}, ${area}` : null, area};
}
