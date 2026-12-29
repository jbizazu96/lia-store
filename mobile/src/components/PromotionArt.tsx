import {PICTURE_SIZE, PROMOTION_PICTURES, type PictureShape} from "@shared/config/promotionLooks";
import type {HomePromotionPicture} from "@shared/types/homePromotion";
import {StyleSheet, View} from "react-native";
import Animated, {Extrapolation, interpolate, useAnimatedStyle, type SharedValue} from "react-native-reanimated";
import Svg, {Path} from "react-native-svg";

const DASH = 24;
const STAR = "M8 0 C8.7 5 11 7.3 16 8 C11 8.7 8.7 11 8 16 C7.3 11 5 8.7 0 8 C5 7.3 7.3 5 8 0Z";
const STARS = [{x: 0, y: 14, size: 15}, {x: 104, y: 2, size: 19}, {x: 108, y: 68, size: 12}];

/* The promotion's picture. `clock` goes from 0 to 1 again and again; at 0 everything is in its place. */
export function PromotionArt({picture, clock}: {picture: HomePromotionPicture; clock: SharedValue<number>}) {
  const {still, moving} = PROMOTION_PICTURES[picture];
  const move = useAnimatedStyle(() => {
    const now = clock.get();
    if (picture === "delivery") {
      /* The road's small bumps. */
      return {transform: [{translateY: -Math.abs(Math.sin(now * 8 * Math.PI)) * 3}, {rotate: `${Math.sin(now * 8 * Math.PI) * 1.5}deg`}]};
    }
    if (picture === "discount") return {transform: [{rotate: `${Math.sin(now * 4 * Math.PI) * 13}deg`}]};
    if (picture === "student") {
      /* Thrown up, once around, and caught. */
      const flight = interpolate(now, [0.1, 0.55], [0, 1], Extrapolation.CLAMP);
      const squash = interpolate(now, [0.55, 0.6, 0.68], [0, 1, 0], Extrapolation.CLAMP);
      return {transform: [{translateY: -Math.sin(flight * Math.PI) * 30 + squash * 5}, {rotate: `${flight * 360}deg`}, {scaleY: 1 - squash * 0.12}]};
    }
    /* The lid shakes, jumps up and closes. */
    const shake = interpolate(now, [0, 0.1, 0.32, 0.36], [0, 1, 1, 0], Extrapolation.CLAMP);
    const open = interpolate(now, [0.36, 0.46, 0.7, 0.8], [0, 1, 1, 0], Extrapolation.CLAMP);
    return {transform: [{translateY: -open * 16}, {rotate: `${Math.sin(now * 40 * Math.PI) * 3 * shake - open * 12}deg`}]};
  });
  const road = useAnimatedStyle(() => ({transform: [{translateX: -((clock.get() * 10) % 1) * DASH}]}));

  return (
    <View style={styles.art}>
      <Shapes shapes={still}/>
      {picture === "delivery" ? (
        <View style={styles.road}>
          <Animated.View style={road}>
            <Svg width={PICTURE_SIZE + DASH} height={4}>
              <Path d={`M0 2 H${PICTURE_SIZE + DASH}`} stroke="#ffffff" strokeWidth={3} strokeDasharray={`${DASH / 2} ${DASH / 2}`}/>
            </Svg>
          </Animated.View>
        </View>
      ) : null}
      {STARS.map((star, index) => <Star key={star.x} {...star} index={index} clock={clock}/>)}
      <Animated.View style={[StyleSheet.absoluteFill, {transformOrigin: ORIGINS[picture]}, move]}><Shapes shapes={moving}/></Animated.View>
    </View>
  );
}

/* What each picture turns around: the tag its nail, the lid its left corner. */
const ORIGINS: Record<HomePromotionPicture, string> = {
  delivery: "60px 100px",
  discount: "60px 9px",
  student: "60px 58px",
  gift: "20px 58px",
};

function Shapes({shapes}: {shapes: PictureShape[]}) {
  return (
    <Svg width={PICTURE_SIZE} height={PICTURE_SIZE} style={styles.shapes}>
      {shapes.map(({d, fill = "none", stroke, width}) => (
        <Path key={d} d={d} fill={fill} stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round"/>
      ))}
    </Svg>
  );
}

function Star({x, y, size, index, clock}: {x: number; y: number; size: number; index: number; clock: SharedValue<number>}) {
  const twinkle = useAnimatedStyle(() => {
    const light = 0.5 + 0.5 * Math.cos((clock.get() * 2 + index / STARS.length) * 2 * Math.PI);
    return {opacity: 0.35 + 0.65 * light, transform: [{scale: 0.7 + 0.3 * light}]};
  });
  return (
    <Animated.View style={[styles.star, {left: x, top: y}, twinkle]}>
      <Svg width={size} height={size} viewBox="0 0 16 16"><Path d={STAR} fill="#ffffff"/></Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  art: {width: PICTURE_SIZE, height: PICTURE_SIZE},
  shapes: {position: "absolute", overflow: "visible"},
  road: {position: "absolute", top: 102, left: 0, right: 0, overflow: "hidden"},
  star: {position: "absolute"},
});
