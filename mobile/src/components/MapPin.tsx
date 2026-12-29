import type {ReactNode} from "react";
import {StyleSheet, View, type StyleProp, type ViewStyle} from "react-native";
import {colors} from "@/theme";

const TIP = 9;

/* How far the point of a pin is under its top. */
export const pinHeight = (size: number) => size + TIP;

/* A round pin with a point under it. Place it by its top left corner. */
export function MapPin({size, style, children}: {size: number; style: StyleProp<ViewStyle>; children: ReactNode}) {
  return (
    <View pointerEvents="none" style={[styles.pin, {width: size, height: pinHeight(size)}, style]}>
      <View style={[styles.tip, {left: size / 2 - TIP}]}/>
      <View style={[styles.head, {width: size, height: size, borderRadius: size / 2}]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  pin: {position: "absolute"},
  tip: {
    position: "absolute",
    bottom: 3,
    width: TIP * 2,
    height: TIP * 2,
    borderRadius: 3,
    transform: [{rotate: "45deg"}],
    backgroundColor: colors.primary,
  },
  head: {
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
});
