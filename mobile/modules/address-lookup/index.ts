import {requireNativeModule} from "expo";

export interface FoundAddress {
  latitude: number;
  longitude: number;
  /* Only when the phone found the building itself, not just the street or town. */
  streetNumber: string | null;
}

/*
 * The phone's own address search: Apple's on iPhone, Google's on Android. It
 * needs no key and no location permission. Null when nothing is found.
 */
const {findAddress} = requireNativeModule<{findAddress: (text: string) => Promise<FoundAddress | null>}>("AddressLookup");

export {findAddress};
