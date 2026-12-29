import {Image} from "expo-image";
import {useIsFocused} from "expo-router/react-navigation";
import {useEffect} from "react";
import {StyleSheet, View} from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, {ClipPath, Defs, G, Path} from "react-native-svg";
import {Icon, type IconName} from "@/components/Icon";
import {RoadLines} from "@/components/Road";
import {colors} from "@/theme";

const WIDTH = 320;
const HEIGHT = 290;
const BAG = {width: 150, height: 132, top: 150};
const BAG_FRONT = "M12 14 H138 L146 114 a16 16 0 0 1 -16 18 H20 a16 16 0 0 1 -16 -18 Z";
const BALL = 84;
/* How long one product's turn takes. */
const TURN_MS = 1900;

/* Where the products wait, from the middle of the scene, and what shows until their pictures are here. */
const PLACES: {x: number; y: number; icon: IconName}[] = [
  {x: -108, y: 76, icon: "utensils"},
  {x: 0, y: 6, icon: "shopping-basket"},
  {x: 108, y: 76, icon: "store"},
];
const TURNS = PLACES.length;

/* Products jump into a shopping bag one after the other, and the bag bounces. Only decoration. */
export function HungryBag({pictures}: {pictures: string[]}) {
  const focused = useIsFocused();
  const still = useReducedMotion();
  /* Counts the turns: 1.5 is the middle of the second product's jump. */
  const clock = useSharedValue(0);
  useEffect(() => {
    if (!focused || still) return;
    clock.set(0);
    clock.set(withRepeat(withTiming(TURNS, {duration: TURNS * TURN_MS, easing: Easing.linear}), -1));
    return () => {
      cancelAnimation(clock);
      clock.set(0);
    };
  }, [clock, focused, still]);

  const bag = useAnimatedStyle(() => {
    const turn = clock.get() % 1;
    const squash = interpolate(turn, [0, 0.4, 0.48, 0.58, 0.68, 0.78, 1], [0, 0, 1, -0.7, 0.35, 0, 0]);
    return {transform: [{scaleX: 1 + squash * 0.07}, {scaleY: 1 - squash * 0.1}]};
  });
  const shadow = useAnimatedStyle(() => ({
    transform: [{scaleX: interpolate(clock.get() % 1, [0, 0.4, 0.48, 0.58, 0.78, 1], [1, 1, 1.14, 0.94, 1, 1])}],
  }));

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.scene}
    >
      <View style={styles.glow}/>
      <Animated.View style={[styles.shadow, shadow]}/>
      <Animated.View style={[styles.bag, bag]}>
        {/* The inside and the far handle, behind the products. */}
        <Svg width={BAG.width} height={BAG.height + 40} viewBox="0 -40 150 172" style={styles.bagArt}>
          <Path d="M48 14 V-4 a27 27 0 0 1 54 0 V14" fill="none" stroke={colors.primary} strokeWidth={8} strokeLinecap="round"/>
          <Path d="M14 6 H136 L132 26 H18 Z" fill="#7c2000"/>
        </Svg>
      </Animated.View>
      {PLACES.map((place, index) => (
        <Ball key={place.icon} place={place} index={index} clock={clock} picture={pictures[index]}/>
      ))}
      <Animated.View style={[styles.bag, bag]}>
        <Svg width={BAG.width} height={BAG.height + 40} viewBox="0 -40 150 172" style={styles.bagArt}>
          <Defs><ClipPath id="bag"><Path d={BAG_FRONT}/></ClipPath></Defs>
          <G clipPath="url(#bag)">
            <Path d={BAG_FRONT} fill={colors.primary}/>
            <RoadLines path="M-14 92 C 30 98, 50 60, 80 62 S 124 76, 170 34" width={24}/>
          </G>
        </Svg>
      </Animated.View>
    </View>
  );
}

function Ball({place, index, clock, picture}: {
  place: (typeof PLACES)[number];
  index: number;
  clock: SharedValue<number>;
  picture?: string;
}) {
  const style = useAnimatedStyle(() => {
    const now = clock.get();
    /* From 0 to 1 during its own turn. */
    const own = (now - index + TURNS) % TURNS;
    const back = own > 0.62;
    const jump = back ? 0 : interpolate(own, [0, 0.4], [0, 1], "clamp");
    const sink = back ? 0 : interpolate(own, [0.4, 0.5], [0, 1], "clamp");
    /* Whole rounds, so the end meets the start. */
    const float = Math.sin(((now * 2) / TURNS + index / TURNS) * 2 * Math.PI) * 5 * (1 - jump);
    const mouth = BAG.top - BALL / 2 - 8;
    return {
      opacity: sink === 1 ? 0 : 1,
      transform: [
        {translateX: place.x * (1 - jump)},
        {translateY: place.y + (mouth - place.y) * jump * jump - Math.sin(jump * Math.PI) * 46 + sink * 70 + float},
        {rotate: `${jump * (place.x < 0 ? 28 : -28)}deg`},
        {scale: back ? interpolate(own, [0.62, 0.72, 0.84, 0.94], [0, 0, 1.12, 1], "clamp") : 1 - jump * 0.22},
      ],
    };
  });
  return (
    <Animated.View style={[styles.ball, style]}>
      <Icon name={place.icon} size={32} color={colors.primary}/>
      {picture ? (
        <View style={styles.pictureBox}><Image source={picture} style={styles.picture} contentFit="contain" transition={200}/></View>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: {width: WIDTH, height: HEIGHT, alignSelf: "center"},
  glow: {
    position: "absolute",
    top: 24,
    left: (WIDTH - 250) / 2,
    width: 250,
    height: 250,
    borderRadius: 125,
    backgroundColor: colors.primarySoft,
  },
  shadow: {
    position: "absolute",
    top: BAG.top + BAG.height - 6,
    left: (WIDTH - 140) / 2,
    width: 140,
    height: 14,
    borderRadius: 7,
    backgroundColor: "rgba(124, 32, 0, 0.16)",
  },
  bag: {
    position: "absolute",
    top: BAG.top,
    left: (WIDTH - BAG.width) / 2,
    width: BAG.width,
    height: BAG.height,
    transformOrigin: "bottom",
  },
  bagArt: {position: "absolute", top: -40, left: 0},
  ball: {
    position: "absolute",
    top: 0,
    left: (WIDTH - BALL) / 2,
    width: BALL,
    height: BALL,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: BALL / 2,
    backgroundColor: colors.surface,
    boxShadow: "0px 6px 16px rgba(80, 25, 0, 0.16)",
  },
  pictureBox: {...StyleSheet.absoluteFill, padding: 14, borderRadius: BALL / 2, backgroundColor: colors.surface},
  picture: {flex: 1},
});
