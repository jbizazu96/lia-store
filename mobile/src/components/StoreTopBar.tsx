import {useRouter} from "expo-router";
import {useEffect, useState, type ReactNode} from "react";
import {Animated, Pressable, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {FavoriteButton} from "@/components/FavoriteButton";
import {Icon} from "@/components/Icon";
import {LightStatusBar} from "@/components/LightStatusBar";
import {Text} from "@/components/Text";
import {colors, GUTTER} from "@/theme";

/* The height of the bar under the clock. */
export const STORE_BAR = 58;

interface StoreTopBarProps {
  storeId: string;
  storeName: string;
  /* True once the store's name has scrolled away: a white bar shows it instead. */
  solid: boolean;
  /* Adds search: a round button, then a field in place of the name. */
  search?: boolean;
  /* Appears under the white bar, with it or once `below` is true. */
  children?: ReactNode;
  below?: boolean;
}

/* Back and save, floating over a store's banner. */
export function StoreTopBar({storeId, storeName, solid, search, children, below = solid}: StoreTopBarProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [shown] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(shown, {toValue: solid ? 1 : 0, duration: 180, useNativeDriver: true}).start();
  }, [shown, solid]);
  const [belowShown] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(belowShown, {toValue: below ? 1 : 0, duration: 180, useNativeDriver: true}).start();
  }, [belowShown, below]);
  const openSearch = () => router.push({pathname: "/store/[storeId]/search", params: {storeId}});
  const bar = (
    <View pointerEvents="box-none" style={[styles.bar, {height: insets.top + STORE_BAR, paddingTop: insets.top}]}>
      {solid ? null : <LightStatusBar/>}
      <Animated.View pointerEvents={solid ? "auto" : "none"} style={[styles.white, {opacity: shown}]}/>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => { if (router.canGoBack()) router.back(); else router.replace("/"); }}
        style={({pressed}) => [styles.round, solid && styles.gray, pressed && styles.pressed]}
      >
        <Icon name="arrow-left" size={24}/>
      </Pressable>
      {search ? (
        <Animated.View
          pointerEvents={solid ? "auto" : "none"}
          accessibilityElementsHidden={!solid}
          importantForAccessibility={solid ? "auto" : "no-hide-descendants"}
          style={[styles.title, {opacity: shown}]}
        >
          <Pressable
            accessibilityRole="search"
            onPress={openSearch}
            style={({pressed}) => [styles.field, pressed && styles.pressed]}
          >
            <Icon name="search" size={21}/>
            <Text style={styles.fieldText} numberOfLines={1}>Search in {storeName}</Text>
          </Pressable>
        </Animated.View>
      ) : (
        <Animated.View pointerEvents="none" style={[styles.title, {opacity: shown}]}>
          {/* The page's own heading has the same name. */}
          <Text accessible={false} style={styles.name} numberOfLines={1}>{storeName}</Text>
        </Animated.View>
      )}
      {search && !solid ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Search in ${storeName}`}
          onPress={openSearch}
          style={({pressed}) => [styles.round, pressed && styles.pressed]}
        >
          <Icon name="search" size={22}/>
        </Pressable>
      ) : null}
      <FavoriteButton storeId={storeId} storeName={storeName} style={[styles.save, solid && styles.gray]}/>
    </View>
  );
  if (!children) return bar;
  return (
    <>
      {bar}
      <Animated.View
        pointerEvents={below ? "auto" : "none"}
        accessibilityElementsHidden={!below}
        importantForAccessibility={below ? "auto" : "no-hide-descendants"}
        style={[styles.below, {top: insets.top + STORE_BAR, opacity: belowShown}]}
      >
        {children}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: GUTTER,
  },
  white: {...StyleSheet.absoluteFill, backgroundColor: colors.surface},
  round: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 22,
    backgroundColor: colors.surface,
  },
  gray: {backgroundColor: colors.fill},
  pressed: {opacity: 0.6},
  title: {flex: 1},
  name: {fontSize: 19, fontWeight: "800", letterSpacing: -0.3, color: colors.text},
  field: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    borderRadius: 22,
    backgroundColor: colors.fill,
  },
  fieldText: {flex: 1, fontSize: 16, color: colors.muted},
  below: {position: "absolute", left: 0, right: 0, zIndex: 1},
  save: {position: "relative", top: 0, right: 0},
});
