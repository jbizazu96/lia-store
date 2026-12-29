import {hasValidRouteCoordinates} from "@shared/delivery/routing";
import {useEffect, useState} from "react";
import type {CustomerAddress} from "@/services/account";
import {addressSearch, type TypedAddress} from "@/utils/addressPlace";
import {findAddress} from "../../modules/address-lookup";

/* Long enough to finish a word, so the phone isn't asked for every letter. */
const PAUSE_MS = 700;

export interface AddressPlace {
  latitude: number;
  longitude: number;
  /* The building itself, not only its town. */
  exact: boolean;
}

async function find(building: string | null, area: string): Promise<AddressPlace | null> {
  const found = building ? await findAddress(building) : null;
  if (found?.streetNumber) return {latitude: found.latitude, longitude: found.longitude, exact: true};
  const town = await findAddress(area);
  return town && {latitude: town.latitude, longitude: town.longitude, exact: false};
}

/*
 * Where an address is, while it is being typed. Only for showing it: LIA's
 * server finds the address again when it is saved.
 */
export function useAddressPlace(address: TypedAddress, saved: CustomerAddress | null) {
  const savedPlace = saved && hasValidRouteCoordinates(saved)
    ? {latitude: saved.latitude, longitude: saved.longitude, exact: true} : null;
  const isSaved = savedPlace !== null
    && (["street", "city", "state", "zip"] as const).every((field) => address[field] === saved?.[field]);
  const search = addressSearch(address);
  const building = search?.building ?? null;
  const area = search?.area ?? null;
  const key = `${building}|${area}`;
  const [result, setResult] = useState<{key: string; place: AddressPlace | null}>({key: "", place: savedPlace});

  useEffect(() => {
    if (isSaved || !area) return;
    let current = true;
    const timer = setTimeout(() => {
      find(building, area)
        .catch(() => null)
        .then((place) => {
          /* Stay where the map was when the phone finds nothing or is offline. */
          if (current) setResult((last) => ({key, place: place ?? (last.place && {...last.place, exact: false})}));
        });
    }, PAUSE_MS);
    return () => { current = false; clearTimeout(timer); };
  }, [isSaved, building, area, key]);

  if (isSaved) return {place: savedPlace, searching: false};
  return {place: result.place, searching: area !== null && result.key !== key};
}
