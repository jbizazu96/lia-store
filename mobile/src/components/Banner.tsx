import {Image} from "expo-image";
import {useRouter, type Href} from "expo-router";
import {Pressable, ScrollView, StyleSheet, useWindowDimensions, View} from "react-native";
import Svg from "react-native-svg";
import {RoadLines, RoadStop} from "@/components/Road";
import {Text} from "@/components/Text";
import {useAutoSlide} from "@/hooks/useAutoSlide";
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

/*
 * The orange top of Home. The LIA road runs from the store to the picture
 * on the right, and the slides change by themselves. Each slide has one or
 * more versions, and shows the next one every time it comes around.
 * Undefined slides are still loading.
 */
export function Banner({slides, seconds}: {slides: Slide[][] | undefined; seconds: number}) {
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
      {/* A new set of slides starts again from the first. */}
      {slides?.length ? <Slides key={slides.map(([{id}]) => id).join()} slides={slides} width={width} seconds={seconds}/> : null}
    </View>
  );
}

function Slides({slides, width, seconds}: {slides: Slide[][]; width: number; seconds: number}) {
  const router = useRouter();
  const {list, position, round, atCopy, scrollProps} = useAutoSlide(slides.length, width, seconds * 1000, true);
  const several = slides.length > 1;
  const version = (versions: Slide[], turn: number) => versions[turn % versions.length];
  /* Slides only change while out of view: the first one while its copy shows, the copy after that. */
  const shown = slides.map((versions, index) => version(versions, index === 0 && atCopy ? round + 1 : round));
  if (several) shown.push(version(slides[0], position === 0 ? round : round + 1));

  return (
    <>
      <ScrollView
        ref={list}
        {...scrollProps}
        pagingEnabled
        scrollEnabled={several}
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
