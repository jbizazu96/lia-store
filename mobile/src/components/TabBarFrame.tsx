import {BlurTargetView, BlurView} from "expo-blur";
import {GlassView, isLiquidGlassAvailable} from "expo-glass-effect";
import {usePathname, useRouter} from "expo-router";
import {useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode} from "react";
import {Platform, Pressable, StyleSheet, useWindowDimensions, View} from "react-native";
import Animated, {interpolate, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming} from "react-native-reanimated";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {useCart} from "@/context/CartContext";
import {FULL_HEIGHT, TabBarContext, useTabBarBottom} from "@/context/TabBarContext";
import {colors, FLOATING_SHADOW, GUTTER} from "@/theme";
import {itemCount} from "@/utils/cart";

const TABS = [
  {path: "/", label: "Home", icon: "house"},
  {path: "/orders", label: "Orders", icon: "shopping-bag"},
  {path: "/support", label: "Support", icon: "help"},
  {path: "/profile", label: "Profile", icon: "user"},
] as const satisfies {path: string; label: string; icon: IconName}[];

const SMALL_HEIGHT = 50;
const SMALL_WIDTH = 236;
const LABEL_HEIGHT = 16;
const BLUR = 35;
const PADDING = 5;
/* Between the bar and the cart. */
const CART_GAP = 10;
/* The front of the drop arrives first and its back follows, so it stretches. */
const FRONT = {mass: 1, stiffness: 320, damping: 32};
const BACK = {mass: 1, stiffness: 90, damping: 16};
/* Apple's own glass, on iPhones with iOS 26 or newer. */
const LIQUID_GLASS = isLiquidGlassAvailable();
/* Older Android phones can't blur what is behind the bar, so it is nearly solid there. */
const CAN_BLUR = Platform.OS === "ios" || Number(Platform.Version) >= 31;

/*
 * The phones' own tab bars are hidden and this glass bar lies over the pages
 * instead: Android's can't float, and the iPhone's doesn't open again on the
 * way up. It shrinks to its icons while a customer scrolls down. A drop of
 * glass marks the chosen tab and flows to the next one. Once the cart has
 * something, the bar makes room for a round cart button on its right.
 */
export function TabBarFrame({children, unread}: {children: ReactNode; unread: string}) {
  const router = useRouter();
  const pathname = usePathname();
  const bottom = useTabBarBottom();
  const {width} = useWindowDimensions();
  const blur = useBlurStrength();
  const pages = useRef<ComponentRef<typeof View>>(null);
  const small = useSharedValue(0);
  const setSmall = useCallback((value: boolean) => {
    small.set(withTiming(value ? 1 : 0, {duration: 220}));
  }, [small]);

  /* A page opened over the tabs has its own path; the tab below stays chosen. */
  const [current, setCurrent] = useState<string>("/");
  if (pathname !== current && TABS.some(({path}) => path === pathname)) setCurrent(pathname);
  const front = useSharedValue(0);
  const back = useSharedValue(0);
  const flowTo = useCallback((path: string) => {
    const tab = TABS.findIndex((entry) => entry.path === path);
    front.set(withSpring(tab, FRONT));
    back.set(withSpring(tab, BACK));
  }, [front, back]);
  useEffect(() => {
    setSmall(false);
    flowTo(current);
  }, [current, setSmall, flowTo]);

  const fullWidth = Math.min(width - GUTTER * 2, 460);
  const count = itemCount(useCart().items);
  const filled = count > 0;
  const cart = useSharedValue(filled ? 1 : 0);
  useEffect(() => { cart.set(withTiming(filled ? 1 : 0, {duration: 260})); }, [cart, filled]);

  const height = useDerivedValue(() => interpolate(small.get(), [0, 1], [FULL_HEIGHT, SMALL_HEIGHT]));
  const barWidth = useDerivedValue(() => interpolate(
    small.get(), [0, 1], [fullWidth - cart.get() * (FULL_HEIGHT + CART_GAP), SMALL_WIDTH],
  ));
  const barStyle = useAnimatedStyle(() => ({width: barWidth.get(), height: height.get()}));
  const cartStyle = useAnimatedStyle(() => ({
    width: height.get() * cart.get(),
    height: height.get(),
    marginLeft: CART_GAP * cart.get(),
    opacity: cart.get(),
    transform: [{scale: interpolate(cart.get(), [0, 1], [0.5, 1])}],
  }));
  const dropStyle = useAnimatedStyle(() => {
    const tab = (barWidth.get() - PADDING * 2) / TABS.length;
    const stretch = Math.abs(front.get() - back.get());
    return {
      left: PADDING + Math.min(front.get(), back.get()) * tab,
      width: (stretch + 1) * tab,
      transform: [{scaleY: interpolate(stretch, [0, 0.4], [1, 1.14], "clamp")}],
    };
  });
  /* Clear glass while it moves, orange when it rests. */
  const clearStyle = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(front.get() - back.get()), [0.02, 0.3], [0, 1], "clamp"),
  }));
  const restStyle = useAnimatedStyle(() => ({
    opacity: interpolate(Math.abs(front.get() - back.get()), [0.02, 0.3], [1, 0.35], "clamp"),
  }));
  const labelStyle = useAnimatedStyle(() => ({
    height: interpolate(small.get(), [0, 1], [LABEL_HEIGHT, 0]),
    opacity: interpolate(small.get(), [0, 0.6], [1, 0], "clamp"),
  }));

  return (
    <TabBarContext value={setSmall}>
      <View style={styles.frame}>
        <BlurTargetView ref={pages} style={styles.frame}>{children}</BlurTargetView>
        <View pointerEvents="box-none" style={[styles.row, {bottom}]}>
          <Animated.View accessibilityRole="tablist" style={[styles.bar, !LIQUID_GLASS && styles.shadow, barStyle]}>
            {LIQUID_GLASS ? <GlassView pointerEvents="none" colorScheme="light" style={styles.liquid}/> : (
              <View pointerEvents="none" style={styles.glass}>
                <BlurView
                  blurTarget={pages}
                  blurMethod="dimezisBlurViewSdk31Plus"
                  intensity={blur}
                  blurReductionFactor={1.6}
                  tint="light"
                  style={StyleSheet.absoluteFill}
                />
                <View style={[StyleSheet.absoluteFill, styles.tint]}/>
              </View>
            )}
            <Animated.View pointerEvents="none" style={[styles.drop, dropStyle]}>
              <Animated.View style={[styles.rest, restStyle]}/>
              <Animated.View style={[styles.clear, clearStyle]}/>
            </Animated.View>
            {TABS.map(({path, label, icon}) => {
              const chosen = path === current;
              const news = path === "/profile" ? unread : "";
              return (
                <Pressable
                  key={path}
                  accessibilityRole="tab"
                  accessibilityState={{selected: chosen}}
                  accessibilityLabel={news ? `${label}, ${news} new` : label}
                  onPress={() => {
                    setSmall(false);
                    flowTo(path);
                    router.navigate(path);
                  }}
                  style={({pressed}) => [styles.tab, pressed && styles.pressed]}
                >
                  <View>
                    <Icon name={icon} color={chosen ? colors.primary : colors.text}/>
                    {news ? <View style={styles.badge}><Text style={styles.count}>{news}</Text></View> : null}
                  </View>
                  <Animated.View style={[styles.labelBox, labelStyle]}>
                    <Text style={[styles.label, chosen && styles.chosenLabel]} numberOfLines={1} maxFontSizeMultiplier={1.1}>
                      {label}
                    </Text>
                  </Animated.View>
                </Pressable>
              );
            })}
          </Animated.View>
          {filled ? (
            <Animated.View style={[styles.cart, cartStyle]}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View cart, ${count} ${count === 1 ? "item" : "items"}`}
                onPress={() => router.push("/cart")}
                style={({pressed}) => [styles.cartButton, pressed && styles.pressed]}
              >
                <View>
                  <Icon name="shopping-bag" color="#ffffff"/>
                  <View style={[styles.badge, styles.cartBadge]}><Text style={[styles.count, styles.cartCount]}>{count}</Text></View>
                </View>
                <Animated.View style={[styles.labelBox, labelStyle]}>
                  <Text style={[styles.label, styles.cartLabel]} numberOfLines={1} maxFontSizeMultiplier={1.1}>Cart</Text>
                </Animated.View>
              </Pressable>
            </Animated.View>
          ) : null}
        </View>
      </View>
    </TabBarContext>
  );
}

/*
 * On Android the blur forgets its strength when it finds the page behind it,
 * just after the bar first shows. A small change afterwards sets it again.
 */
function useBlurStrength(): number {
  const [strength, setStrength] = useState(BLUR - 1);
  useEffect(() => {
    const timer = setTimeout(() => setStrength(BLUR), 200);
    return () => clearTimeout(timer);
  }, []);
  return strength;
}

const styles = StyleSheet.create({
  frame: {flex: 1},
  row: {position: "absolute", left: 0, right: 0, flexDirection: "row", justifyContent: "center"},
  bar: {
    flexDirection: "row",
    padding: PADDING,
    borderRadius: FULL_HEIGHT / 2,
  },
  shadow: {boxShadow: FLOATING_SHADOW},
  liquid: {...StyleSheet.absoluteFill, borderRadius: FULL_HEIGHT / 2},
  glass: {
    ...StyleSheet.absoluteFill,
    overflow: "hidden",
    borderRadius: FULL_HEIGHT / 2,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.8)",
  },
  tint: {backgroundColor: CAN_BLUR ? "rgba(255, 255, 255, 0.4)" : "rgba(255, 255, 255, 0.94)"},
  tab: {flex: 1, alignItems: "center", justifyContent: "center", borderRadius: FULL_HEIGHT / 2},
  drop: {position: "absolute", top: PADDING, bottom: PADDING},
  rest: {...StyleSheet.absoluteFill, borderRadius: FULL_HEIGHT / 2, backgroundColor: "rgba(202, 53, 0, 0.12)"},
  clear: {
    ...StyleSheet.absoluteFill,
    borderRadius: FULL_HEIGHT / 2,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.95)",
    /* Light falls on the top edge and comes back at the bottom, as in a drop. */
    experimental_backgroundImage:
      "linear-gradient(to bottom, rgba(255, 255, 255, 0.85) 0%, rgba(255, 255, 255, 0.2) 45%, rgba(255, 255, 255, 0.55) 100%)",
    boxShadow: "0px 4px 12px rgba(80, 25, 0, 0.3), inset 0px -4px 8px rgba(202, 53, 0, 0.22)",
  },
  pressed: {opacity: 0.6},
  labelBox: {overflow: "hidden", justifyContent: "flex-end"},
  label: {fontSize: 12, lineHeight: 15, fontWeight: "600", color: colors.text},
  chosenLabel: {fontWeight: "700", color: colors.primary},
  badge: {
    position: "absolute",
    top: -5,
    right: -9,
    minWidth: 17,
    height: 17,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 9,
    backgroundColor: colors.red,
  },
  cart: {borderRadius: FULL_HEIGHT / 2, backgroundColor: colors.bright, boxShadow: FLOATING_SHADOW},
  cartButton: {flex: 1, alignItems: "center", justifyContent: "center"},
  cartBadge: {backgroundColor: "#ffffff"},
  cartCount: {color: colors.primary},
  cartLabel: {fontWeight: "700", color: "#ffffff"},
  count: {fontSize: 11, lineHeight: 14, fontWeight: "700", color: "#ffffff"},
});
