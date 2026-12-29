import {Linking, Platform, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

/* The phone's own maps app, at this address. */
export function openDirections(address: string) {
  const place = encodeURIComponent(address);
  void Linking.openURL(Platform.OS === "ios" ? `https://maps.apple.com/?q=${place}` : `geo:0,0?q=${place}`);
}

/* Looks like a button; what is around it takes the tap. */
export function DirectionsLabel() {
  return (
    <View style={styles.label}>
      <Icon name="map-pin" size={18} color="#ffffff"/>
      <Text style={styles.text}>Directions</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 22,
    backgroundColor: colors.primary,
  },
  text: {fontSize: 15, fontWeight: "700", color: "#ffffff"},
});
