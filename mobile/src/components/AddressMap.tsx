import {useEffect, useState} from "react";
import {Keyboard, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {StreetMap} from "@/components/StreetMap";
import {Text} from "@/components/Text";
import type {AddressPlace} from "@/hooks/useAddressPlace";
import {colors, FLOATING_SHADOW} from "@/theme";

/* The whole country, until there is something to look for. */
const COUNTRY = {latitude: 39.5, longitude: -96.5, zoom: 2.4};

/* Stays above the form, so it can be seen while typing. */
export function AddressMap({place, searching, hasStreet}: {
  place: AddressPlace | null;
  searching: boolean;
  hasStreet: boolean;
}) {
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", () => setTyping(true));
    const hidden = Keyboard.addListener("keyboardDidHide", () => setTyping(false));
    return () => { shown.remove(); hidden.remove(); };
  }, []);

  const hint = searching || place?.exact ? ""
    : place ? `${hasStreet ? "Check" : "Add"} the street to see your home` : "Your address shows here as you type";
  const view = place ? {latitude: place.latitude, longitude: place.longitude, zoom: place.exact ? 16 : 11.5} : COUNTRY;
  return (
    <StreetMap
      {...view}
      pin={place?.exact ? <Icon name="house" size={26} color={colors.primary}/> : null}
      style={typing ? styles.small : styles.map}
    >
      {hint ? <View style={styles.hint}><Text accessibilityLiveRegion="polite" style={styles.hintText}>{hint}</Text></View> : null}
    </StreetMap>
  );
}

const styles = StyleSheet.create({
  map: {height: 230},
  /* Leaves room for the box being typed in, above the keyboard. */
  small: {height: 150},
  hint: {
    position: "absolute",
    top: 12,
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: colors.surface,
    boxShadow: FLOATING_SHADOW,
  },
  hintText: {fontSize: 14, lineHeight: 18, fontWeight: "600", color: colors.text},
});
