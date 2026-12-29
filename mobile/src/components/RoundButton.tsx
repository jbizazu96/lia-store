import {Pressable, StyleSheet, View} from "react-native";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors, FLOATING_SHADOW} from "@/theme";

/* A round white button with a count, for the top of a page. */
export function RoundButton({icon, label, count, countColor, onPress}: {
  icon: IconName;
  /* For screen readers, with the count in words. */
  label: string;
  count: string;
  countColor: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({pressed}) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name={icon} color={colors.primary}/>
      {count ? (
        <View style={[styles.badge, {backgroundColor: countColor}]}><Text style={styles.count}>{count}</Text></View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: colors.surface,
    boxShadow: FLOATING_SHADOW,
  },
  pressed: {opacity: 0.6},
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 22,
    height: 22,
    paddingHorizontal: 5,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#ffffff",
  },
  count: {fontSize: 13, lineHeight: 17, fontWeight: "700", color: "#ffffff"},
});
