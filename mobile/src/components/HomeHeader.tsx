import {useRouter} from "expo-router";
import {useEffect, useMemo, useState} from "react";
import {Animated, Pressable, StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {CartButton} from "@/components/CartButton";
import {Icon} from "@/components/Icon";
import {LightStatusBar} from "@/components/LightStatusBar";
import {NotificationButton} from "@/components/NotificationButton";
import {SearchButton} from "@/components/SearchButton";
import {Text} from "@/components/Text";
import {useAuth} from "@/context/AuthContext";
import {colors, GUTTER} from "@/theme";

const GAP = 12;

interface HomeHeaderProps {
  /* What is behind it: the orange card or the white page. */
  onWhite: boolean;
  /* How far the page is scrolled. */
  scroll: Animated.Value;
  /* The space of the address row, which leaves with the page. */
  rowSpace: number;
  /* The address row has left, so only the search box is there. */
  rowGone: boolean;
  onHeight: (height: number) => void;
  onRowSpace: (space: number) => void;
}

/*
 * Where to deliver, the cart and the way to search, floating over Home.
 * It has no bar of its own: a see-through tint in the color of what is
 * behind it keeps the address readable, and fades out behind the search box.
 * The address row leaves with the page, and only the search box stays.
 */
export function HomeHeader({onWhite, scroll, rowSpace, rowGone, onHeight, onRowSpace}: HomeHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {status, profile} = useAuth();
  const address = status === "ready" ? profile?.defaultAddress : undefined;
  /* The street is enough here; the address page shows the rest. */
  const place = address?.street ?? (status === "ready" ? "Add your address" : status === "loading" ? " " : "Sign in to add an address");
  const ink = onWhite ? colors.text : "#ffffff";

  const [white] = useState(() => new Animated.Value(0));
  const [orange] = useState(() => Animated.subtract(1, white));
  useEffect(() => {
    Animated.timing(white, {toValue: onWhite ? 1 : 0, duration: 180, useNativeDriver: true}).start();
  }, [white, onWhite]);

  const move = useMemo(() => ({
    transform: [{translateY: scroll.interpolate({inputRange: [0, rowSpace], outputRange: [0, -rowSpace], extrapolate: "clamp"})}],
  }), [scroll, rowSpace]);
  /* Gone before it reaches the clock of the phone. */
  const fade = useMemo(() => ({
    opacity: scroll.interpolate({inputRange: [0, rowSpace * 0.6], outputRange: [1, 0], extrapolate: "clamp"}),
  }), [scroll, rowSpace]);

  return (
    <Animated.View
      pointerEvents="box-none"
      onLayout={({nativeEvent}) => onHeight(nativeEvent.layout.height)}
      style={[styles.header, {paddingTop: insets.top + 8}, move]}
    >
      {onWhite ? null : <LightStatusBar/>}
      <Animated.View pointerEvents="none" style={[styles.tint, styles.orange, {opacity: orange}]}/>
      <Animated.View pointerEvents="none" style={[styles.tint, styles.white, {opacity: white}]}/>
      <Animated.View
        pointerEvents={rowGone ? "none" : "box-none"}
        accessibilityElementsHidden={rowGone}
        importantForAccessibility={rowGone ? "no-hide-descendants" : "auto"}
        onLayout={({nativeEvent}) => onRowSpace(nativeEvent.layout.height + GAP)}
        style={[styles.row, fade]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={address ? `Deliver to ${address.street}, ${address.city}` : place}
          accessibilityHint={address ? "Changes your address" : undefined}
          onPress={() => router.push(status === "ready" ? "/address" : "/sign-in")}
          style={({pressed}) => [styles.place, pressed && styles.pressed]}
        >
          <Icon name="map-pin" size={18} color={onWhite ? colors.primary : ink}/>
          <View style={styles.placeText}>
            <Text style={[styles.label, onWhite && styles.labelOnWhite]}>Deliver to</Text>
            <Text style={[styles.address, {color: ink}]} numberOfLines={1}>{place}</Text>
          </View>
          <Icon name="chevron-down" size={16} color={ink}/>
        </Pressable>
        <View style={styles.buttons}>
          <NotificationButton/>
          <CartButton/>
        </View>
      </Animated.View>
      <SearchButton floating title="Search food, groceries, stores" onPress={() => router.push("/search")}/>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    gap: GAP,
    paddingHorizontal: GUTTER,
    paddingBottom: 12,
  },
  tint: {...StyleSheet.absoluteFill},
  orange: {
    experimental_backgroundImage:
      "linear-gradient(to bottom, rgba(202, 53, 0, 0.92) 0%, rgba(202, 53, 0, 0.92) 78%, rgba(202, 53, 0, 0) 100%)",
  },
  white: {
    experimental_backgroundImage:
      "linear-gradient(to bottom, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0.92) 78%, rgba(255, 255, 255, 0) 100%)",
  },
  row: {flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 16},
  place: {flexShrink: 1, minHeight: 48, flexDirection: "row", alignItems: "center", gap: 6},
  buttons: {flexDirection: "row", gap: 10},
  placeText: {flexShrink: 1},
  pressed: {opacity: 0.6},
  label: {fontSize: 12, lineHeight: 15, color: colors.onPrimary},
  labelOnWhite: {color: colors.muted},
  address: {fontSize: 14, lineHeight: 18, fontWeight: "700"},
});
