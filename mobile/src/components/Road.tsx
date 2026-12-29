import {StyleSheet, View} from "react-native";
import Svg, {Path} from "react-native-svg";
import {Icon, type IconName} from "@/components/Icon";
import {colors} from "@/theme";

/* The curve under the LIA logo, as on the website: the road an order travels. */
export function RoadLines({path, width, soft}: {path: string; width: number; soft?: boolean}) {
  return (
    <>
      <Path d={path} fill="none" stroke={colors.bright} strokeWidth={width} opacity={soft ? 0.5 : 1}/>
      {soft ? null : (
        <Path
          d={path}
          fill="none"
          stroke={colors.roadLine}
          strokeWidth={2.5}
          strokeDasharray="10 12"
          strokeLinecap="round"
        />
      )}
    </>
  );
}

const STOP = 40;

/* A white circle on the road. Place it by its center. */
export function RoadStop({icon, x, y}: {icon: IconName; x: number; y: number}) {
  return (
    <View style={[styles.stop, {left: x - STOP / 2, top: y - STOP / 2}]}>
      <Icon name={icon} size={21} color={colors.primary}/>
    </View>
  );
}

/* The website's sign-in road. It runs past both sides, so it reaches every edge. */
const ROAD = "M-900 190 C -550 190, -190 225, -20 250 C 150 275, 330 215, 420 140 C 480 90, 540 62, 640 50 C 740 38, 900 40, 1500 40";

/* Behind a card on an orange page. Softer at the top, where the title sits. */
export function RoadBackdrop() {
  const road = (soft: boolean) => (
    <Svg width="100%" height={224} viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice">
      <RoadLines path={ROAD} width={64} soft={soft}/>
    </Svg>
  );
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      {road(true)}
      <View style={styles.bottom}>{road(false)}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  bottom: {position: "absolute", left: 0, right: 0, bottom: 0},
  stop: {
    position: "absolute",
    width: STOP,
    height: STOP,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: STOP / 2,
    backgroundColor: colors.surface,
  },
});
