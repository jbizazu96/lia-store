import type {FulfillmentType} from "@shared/types/fulfillment";
import {formatMoney} from "@shared/utils/formatMoney";
import {StyleSheet, useWindowDimensions, View} from "react-native";
import Svg from "react-native-svg";
import {RoadLines, RoadStop} from "@/components/Road";
import {Text} from "@/components/Text";
import {colors, GUTTER} from "@/theme";

const HEIGHT = 122;
const ROAD_Y = 84;

/* How far the cart is from the store's minimum: the bag gets closer to the door. */
export function MinimumRoad({missingCents, minimumCents, type}: {
  missingCents: number;
  minimumCents: number;
  type: FulfillmentType;
}) {
  const width = useWindowDimensions().width - 2 * GUTTER;
  const start = 36;
  const end = width - 36;
  /* Never on top of the door before the minimum is reached. */
  const x = start + (end - start - 46) * Math.max(0, 1 - missingCents / minimumCents);
  const money = (cents: number) => formatMoney(cents / 100);
  return (
    <View
      accessible
      accessibilityLabel={`Add ${money(missingCents)} more to reach the ${money(minimumCents)} ${type} minimum`}
      style={styles.card}
    >
      <Svg width={width} height={HEIGHT} style={StyleSheet.absoluteFill}>
        <RoadLines path={`M-20 ${ROAD_Y} L ${width + 20} ${ROAD_Y}`} width={32}/>
      </Svg>
      <Text style={styles.title}>Add {money(missingCents)} more</Text>
      <Text style={styles.detail}>to reach the {money(minimumCents)} {type} minimum</Text>
      <RoadStop icon="shopping-bag" x={x} y={ROAD_Y}/>
      <RoadStop icon={type === "delivery" ? "house" : "store"} x={end} y={ROAD_Y}/>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {height: HEIGHT, paddingHorizontal: 16, paddingTop: 12, borderRadius: 22, overflow: "hidden", backgroundColor: colors.primary},
  title: {fontSize: 18, lineHeight: 23, fontWeight: "800", letterSpacing: -0.2, color: "#ffffff"},
  detail: {fontSize: 14, lineHeight: 19, color: colors.onPrimary},
});
