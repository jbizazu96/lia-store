import {useRouter} from "expo-router";
import type {ReactNode} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

interface TopBarProps {
  title?: string;
  subtitle?: string;
  /* In place of the title, such as a search box. */
  children?: ReactNode;
  right?: ReactNode;
}

/* The white bar on top of a page. */
export function TopBar({title, subtitle, children, right}: TopBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, {paddingTop: insets.top + 6}]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => { if (router.canGoBack()) router.back(); else router.replace("/"); }}
        style={({pressed}) => [styles.back, pressed && styles.pressed]}
      >
        <Icon name="arrow-left" size={24}/>
      </Pressable>
      <View style={styles.middle}>
        {children ?? (
          <>
            <Text accessibilityRole="header" style={styles.title} numberOfLines={1}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
          </>
        )}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 8,
    paddingRight: 18,
    paddingBottom: 12,
    backgroundColor: colors.surface,
  },
  back: {width: 44, height: 50, alignItems: "center", justifyContent: "center"},
  pressed: {opacity: 0.6},
  middle: {flex: 1},
  title: {fontSize: 20, lineHeight: 25, fontWeight: "800", letterSpacing: -0.3, color: colors.text},
  subtitle: {fontSize: 14, lineHeight: 18, color: colors.muted},
});
