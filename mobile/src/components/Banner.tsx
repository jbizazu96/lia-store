import {Image} from "expo-image";
import {useRouter, type Href} from "expo-router";
import {useIsFocused} from "expo-router/react-navigation";
import {useEffect, useRef, useState, type ComponentRef} from "react";
import {AccessibilityInfo, Pressable, ScrollView, StyleSheet, useWindowDimensions, View} from "react-native";
import Svg from "react-native-svg";
import {RoadLines, RoadStop} from "@/components/Road";
import {Text} from "@/components/Text";
import {colors, GUTTER} from "@/theme";

export interface Slide {
  id: string;
  title: string;
  subtitle: string;
  price?: string;
  /* What the button says. The whole slide can be tapped. */
  action: string;
  target: Href | null;
  imageUrl?: string;
  /* A plate of food fills the circle; a package has to fit inside it. */
  isDish?: boolean;
}

export const BANNER_HEIGHT = 258;
const HEIGHT = BANNER_HEIGHT;
const PLATE = 208;
const SLIDE_MS = 3000;
/* Longer than the phone needs to move to the next slide. */
const MOVE_MS = 700;

/*
 * The orange top of Home. The LIA road runs from the store to the picture
 * on the right, and the slides change by themselves. Each slide has one or
 * more versions, and shows the next one every time it comes around.
 * Undefined slides are still loading.
 */
export function Banner({slides}: {slides: Slide[][] | undefined}) {
  const {width} = useWindowDimensions();
  const store = {x: width * 0.13, y: 218};
  const driver = {x: width * 0.46, y: 188};
  const road = `M-60 214 C -10 218, ${width * 0.06} 221, ${store.x} ${store.y}`
    + ` C ${width * 0.28} 213, ${width * 0.38} 206, ${driver.x} ${driver.y}`
    + ` C ${width * 0.6} 156, ${width * 0.7} 84, ${width * 0.86} 60 S ${width + 40} 40, ${width + 80} 38`;
  return (
    <View style={styles.banner}>
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={StyleSheet.absoluteFill}
      >
        <Svg width={width} height={HEIGHT}><RoadLines path={road} width={50}/></Svg>
        <RoadStop icon="store" {...store}/>
        <RoadStop icon="bike" {...driver}/>
      </View>
      {slides?.length === 0
        ? <Text style={[styles.title, styles.slogan]}>Local stores, brought to your door.</Text>
        /* A new set of slides starts again from the first. */
        : slides ? <Slides key={slides.map(([{id}]) => id).join()} slides={slides} width={width}/> : null}
    </View>
  );
}

function Slides({slides, width}: {slides: Slide[][]; width: number}) {
  const router = useRouter();
  const focused = useIsFocused();
  const list = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const dragging = useRef(false);
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(settling.current), []);
  const [position, setPosition] = useState(0);
  const [round, setRound] = useState(0);
  const [touched, setTouched] = useState(false);
  const still = useStillScreen();
  const several = slides.length > 1;
  /* The first slide again at the end, so the last one also moves forward. */
  const atCopy = position === slides.length;
  const version = (versions: Slide[], turn: number) => versions[turn % versions.length];
  /* Slides only change while out of view: the first one while its copy shows, the copy after that. */
  const shown = slides.map((versions, index) => version(versions, index === 0 && atCopy ? round + 1 : round));
  if (several) shown.push(version(slides[0], position === 0 ? round : round + 1));
  /* Going from the copy back to the first can't be seen, so it always happens. */
  const moving = several && !touched && (atCopy || (focused && !still));

  useEffect(() => {
    if (!moving) return;
    const timer = setTimeout(() => {
      const next = atCopy ? 0 : position + 1;
      list.current?.scrollTo({x: next * width, animated: !atCopy});
      setPosition(next);
      if (atCopy) setRound((current) => current + 1);
    }, atCopy ? MOVE_MS : SLIDE_MS);
    return () => clearTimeout(timer);
  }, [atCopy, moving, position, width]);

  const release = () => { if (!dragging.current) setTouched(false); };

  /* Goes on from where a customer's own swipe ended. */
  function settle() {
    dragging.current = false;
    setPosition(Math.round(offset.current / width));
    setTouched(false);
  }

  return (
    <>
      <ScrollView
        ref={list}
        horizontal
        pagingEnabled
        scrollEnabled={several}
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={({nativeEvent}) => { offset.current = nativeEvent.contentOffset.x; }}
        onTouchStart={() => setTouched(true)}
        onTouchEnd={release}
        /* The page started scrolling instead. */
        onTouchCancel={release}
        onScrollBeginDrag={() => {
          clearTimeout(settling.current);
          dragging.current = true;
          setTouched(true);
        }}
        onScrollEndDrag={() => { settling.current = setTimeout(settle, MOVE_MS); }}
      >
        {shown.map(({id, title, subtitle, action, target, imageUrl, isDish, price}, index) => (
          <Pressable
            key={index === slides.length ? "copy" : id}
            accessibilityElementsHidden={index === slides.length}
            importantForAccessibility={index === slides.length ? "no-hide-descendants" : "auto"}
            accessibilityRole={target ? "button" : "text"}
            accessibilityLabel={[title, subtitle, price, target && action].filter(Boolean).join(", ")}
            disabled={!target}
            onPress={() => { if (target) router.navigate(target); }}
            style={({pressed}) => [styles.slide, {width}, pressed && styles.pressed]}
          >
            {imageUrl ? (
              <View style={styles.plate}>
                <Image
                  source={imageUrl}
                  style={[styles.photo, isDish && styles.dish]}
                  contentFit={isDish ? "cover" : "contain"}
                  transition={150}
                />
              </View>
            ) : null}
            <View style={imageUrl ? styles.beside : undefined}>
              <Text style={styles.title} numberOfLines={2}>{title}</Text>
              {subtitle ? <Text style={styles.subtitle} numberOfLines={price ? 1 : 2}>{subtitle}</Text> : null}
              {price ? <Text style={styles.price}>{price}</Text> : null}
              {target && action ? (
                <View style={styles.action}><Text style={styles.actionText}>{action}</Text></View>
              ) : null}
            </View>
          </Pressable>
        ))}
      </ScrollView>
      {several ? (
        <View pointerEvents="none" style={styles.dots}>
          {slides.map(([{id}], index) => (
            <View key={id} style={[styles.dot, index === position % slides.length && styles.dotShown]}/>
          ))}
        </View>
      ) : null}
    </>
  );
}

/* True for people who asked their phone for less motion or use a screen reader. */
function useStillScreen(): boolean {
  const [reduced, setReduced] = useState(false);
  const [reading, setReading] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    void AccessibilityInfo.isScreenReaderEnabled().then(setReading);
    const subscriptions = [
      AccessibilityInfo.addEventListener("reduceMotionChanged", setReduced),
      AccessibilityInfo.addEventListener("screenReaderChanged", setReading),
    ];
    return () => subscriptions.forEach((subscription) => subscription.remove());
  }, []);
  return reduced || reading;
}

const styles = StyleSheet.create({
  banner: {
    height: HEIGHT,
    overflow: "hidden",
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: colors.primary,
  },
  /* Cut at its edges, or its picture shows on the next slide. */
  slide: {height: HEIGHT, overflow: "hidden", paddingHorizontal: GUTTER, paddingTop: 10},
  pressed: {opacity: 0.9},
  plate: {
    position: "absolute",
    top: 14,
    right: -34,
    width: PLATE,
    height: PLATE,
    borderRadius: PLATE / 2,
    overflow: "hidden",
    backgroundColor: colors.surface,
  },
  photo: {width: "100%", height: "100%", transform: [{scale: 0.74}]},
  /* Pictures of dishes have empty space around them. */
  dish: {transform: [{scale: 1.3}]},
  dots: {position: "absolute", right: GUTTER, bottom: 14, flexDirection: "row", gap: 5},
  dot: {width: 7, height: 7, borderRadius: 4, backgroundColor: "rgba(255, 255, 255, 0.5)"},
  dotShown: {width: 20, backgroundColor: "#ffffff"},
  beside: {width: "52%"},
  title: {fontSize: 28, lineHeight: 31, fontWeight: "800", letterSpacing: -0.6, color: "#ffffff"},
  slogan: {width: "62%", paddingLeft: GUTTER, paddingTop: 14},
  subtitle: {marginTop: 4, fontSize: 15, lineHeight: 20, fontWeight: "500", color: colors.onPrimary},
  price: {fontSize: 17, lineHeight: 22, fontWeight: "800", color: "#ffffff"},
  action: {
    alignSelf: "flex-start",
    minHeight: 42,
    justifyContent: "center",
    marginTop: 12,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  actionText: {fontSize: 15, fontWeight: "700", color: colors.primary},
});
