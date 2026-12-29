import {PROMOTION_COLORS} from "@shared/config/promotionLooks";
import {MOTION_ROUND_MS} from "@shared/config/promotionMotion";
import type {HomePromotion} from "@shared/types/homePromotion";
import {useRouter} from "expo-router";
import {useIsFocused} from "expo-router/react-navigation";
import {useEffect} from "react";
import {Pressable, ScrollView, StyleSheet, useWindowDimensions, View} from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, {Circle, Defs, LinearGradient, Rect, Stop} from "react-native-svg";
import {PromotionArt} from "@/components/PromotionArt";
import {Text} from "@/components/Text";
import {colors, GUTTER} from "@/theme";
import {linkTarget} from "@/utils/links";

const GAP = 12;

/* The admin's promotions: one across the page, or several to swipe through. */
export function PromotionCards({promotions}: {promotions: HomePromotion[]}) {
  const {width} = useWindowDimensions();
  const full = width - GUTTER * 2;
  if (!promotions.length) return null;
  if (promotions.length === 1) {
    return <View style={styles.single}><PromotionCard promotion={promotions[0]} width={full}/></View>;
  }
  /* A little narrower, so the next one shows. */
  const card = full - 26;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToInterval={card + GAP}
      decelerationRate="fast"
      contentContainerStyle={styles.several}
    >
      {promotions.map((promotion) => <PromotionCard key={promotion.id} promotion={promotion} width={card}/>)}
    </ScrollView>
  );
}

function PromotionCard({promotion, width}: {promotion: HomePromotion; width: number}) {
  const router = useRouter();
  const focused = useIsFocused();
  const still = useReducedMotion();
  const clock = useSharedValue(0);
  useEffect(() => {
    if (!focused || still) return;
    clock.set(withRepeat(withTiming(1, {duration: MOTION_ROUND_MS, easing: Easing.linear}), -1));
    return () => {
      cancelAnimation(clock);
      clock.set(0);
    };
  }, [clock, focused, still]);
  /* A light that passes over the button. */
  const shine = useAnimatedStyle(() => ({
    transform: [{translateX: interpolate(clock.get(), [0.78, 0.98], [-60, 260], Extrapolation.CLAMP)}, {rotate: "18deg"}],
  }));

  const {id, title, subtitle, ctaLabel, theme, picture} = promotion;
  const {dark, bright} = PROMOTION_COLORS[theme];
  const link = linkTarget(promotion.targetPath);
  /* A Home saved on the phone by an older version has no storeIds. */
  const storeIds = promotion.storeIds ?? [];
  /* The customer is already on Home, where all the stores are, so open their list, or only the promotion's stores. */
  const target = link === "/"
    ? {pathname: "/stores" as const, params: {freeFrom: promotion.freeDeliveryFromCents ?? "", only: storeIds.join(","), title: storeIds.length ? title : ""}}
    : link;
  return (
    <Pressable
      accessibilityRole={target ? "button" : "text"}
      accessibilityLabel={[title, subtitle, target && ctaLabel].filter(Boolean).join(", ")}
      disabled={!target}
      onPress={() => { if (target) router.navigate(target); }}
      style={({pressed}) => [styles.card, {width, backgroundColor: dark}, pressed && styles.pressed]}
    >
      <View style={StyleSheet.absoluteFill}><Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`promotion-${id}`} x1="0" y1="0" x2="1" y2="0.6">
            <Stop offset="0.4" stopColor={dark}/>
            <Stop offset="1" stopColor={bright}/>
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#promotion-${id})`}/>
        <Circle cx={width - 62} cy="50%" r={92} fill="#ffffff" opacity={0.12}/>
        <Circle cx={width - 62} cy="50%" r={66} fill="#ffffff" opacity={0.12}/>
      </Svg></View>
      <View style={styles.words}>
        <Text style={styles.title} numberOfLines={3}>{title}</Text>
        <Text style={styles.message} numberOfLines={5}>{subtitle}</Text>
        {target ? (
          <View style={styles.button}>
            <Text style={[styles.buttonText, {color: dark}]} numberOfLines={1}>{ctaLabel}</Text>
            <Animated.View style={[styles.shine, {backgroundColor: bright}, shine]}/>
          </View>
        ) : null}
      </View>
      <PromotionArt picture={picture} clock={clock}/>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  single: {paddingHorizontal: GUTTER},
  several: {gap: GAP, paddingHorizontal: GUTTER},
  card: {
    minHeight: 172,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 18,
    paddingRight: 14,
    overflow: "hidden",
    borderRadius: 24,
  },
  pressed: {opacity: 0.92},
  words: {flex: 1},
  title: {fontSize: 23, lineHeight: 26, fontWeight: "800", letterSpacing: -0.4, color: "#ffffff"},
  message: {marginTop: 5, fontSize: 14.5, lineHeight: 19, fontWeight: "500", color: "#ffffff"},
  button: {
    alignSelf: "flex-start",
    minHeight: 42,
    justifyContent: "center",
    marginTop: 13,
    paddingHorizontal: 18,
    overflow: "hidden",
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  buttonText: {fontSize: 15, fontWeight: "800"},
  shine: {position: "absolute", top: -20, left: 0, width: 26, height: 90, opacity: 0.28},
});
