import type {ReactNode} from "react";
import {StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Text} from "@/components/Text";
import {colors, GUTTER} from "@/theme";

/* The page title and top spacing shared by every tab. */
export function TabScreen({title, children}: {title: string; children: ReactNode}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, {paddingTop: insets.top}]}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  title: {
    paddingHorizontal: GUTTER,
    paddingTop: 12,
    paddingBottom: 8,
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -0.5,
    color: colors.text,
  },
});
