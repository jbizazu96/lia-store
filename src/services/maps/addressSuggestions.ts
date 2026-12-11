/*
|--------------------------------------------------------------------------
| Address Suggestions
|--------------------------------------------------------------------------
|
| Suggests US street addresses while someone types, using Google Places
| Autocomplete (New), then fills street, city, state, and ZIP from Google
| Geocoding. It is a convenience only: the onboarding Functions still verify
| every saved address on the server.
|
| If the browser key cannot use the Places API (not enabled, restricted, or
| over quota) suggestions switch off for the rest of the visit and the field
| works as plain text, exactly as before.
|
*/

export interface AddressSuggestion {
  placeId: string;
  mainText: string;
  secondaryText: string;
}

export interface AddressParts {
  address: string;
  city: string;
  state: string;
  zip: string;
}

let unavailable = false;

function apiKey(): string {
  return process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? "";
}

export function addressSuggestionsAvailable(): boolean {
  return !unavailable && Boolean(apiKey());
}

export function newSuggestionSession(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function suggestAddresses(
  input: string,
  sessionToken: string,
  signal?: AbortSignal,
): Promise<AddressSuggestion[]> {
  const query = input.trim();
  if (!addressSuggestionsAvailable() || query.length < 4) return [];
  try {
    const response = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      signal,
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey(),
        "X-Goog-FieldMask": "suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat",
      },
      body: JSON.stringify({
        input: query,
        includedRegionCodes: ["us"],
        includedPrimaryTypes: ["street_address", "premise", "subpremise"],
        sessionToken,
      }),
    });
    if (!response.ok) {
      /* Permission and configuration problems will not fix themselves this visit. */
      if (response.status === 400 || response.status === 401 || response.status === 403) unavailable = true;
      return [];
    }
    const body = await response.json() as {
      suggestions?: Array<{placePrediction?: {placeId?: string; structuredFormat?: {mainText?: {text?: string}; secondaryText?: {text?: string}}}}>;
    };
    return (body.suggestions ?? []).flatMap((suggestion) => {
      const prediction = suggestion.placePrediction;
      const mainText = prediction?.structuredFormat?.mainText?.text ?? "";
      if (!prediction?.placeId || !mainText) return [];
      return [{placeId: prediction.placeId, mainText, secondaryText: prediction.structuredFormat?.secondaryText?.text ?? ""}];
    }).slice(0, 5);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return [];
    return [];
  }
}

/* Street, city, two-letter state, and ZIP for a chosen suggestion. */
export async function addressPartsFor(suggestion: AddressSuggestion): Promise<AddressParts | null> {
  if (!apiKey()) return null;
  try {
    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?place_id=${encodeURIComponent(suggestion.placeId)}&key=${encodeURIComponent(apiKey())}`,
    );
    const body = await response.json() as {
      status?: string;
      results?: Array<{address_components?: Array<{long_name: string; short_name: string; types: string[]}>}>;
    };
    const components = body.status === "OK" ? body.results?.[0]?.address_components ?? [] : [];
    const part = (type: string, short = false) => {
      const component = components.find((item) => item.types.includes(type));
      return component ? (short ? component.short_name : component.long_name) : "";
    };
    const street = [part("street_number"), part("route")].filter(Boolean).join(" ");
    const unit = part("subpremise");
    const city = part("locality") || part("sublocality") || part("postal_town") || part("administrative_area_level_3");
    const state = part("administrative_area_level_1", true);
    const zip = part("postal_code");
    if (!street && !city) return null;
    return {
      address: street ? `${street}${unit ? ` #${unit}` : ""}` : suggestion.mainText,
      city,
      state: /^[A-Z]{2}$/.test(state) ? state : "",
      zip,
    };
  } catch {
    return null;
  }
}
