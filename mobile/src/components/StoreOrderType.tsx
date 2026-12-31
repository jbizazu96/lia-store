import type {FulfillmentType} from "@shared/types/fulfillment";
import type {Store} from "@shared/types/store";
import {Pressable, StyleSheet, View} from "react-native";
import {Text} from "@/components/Text";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useFulfillment} from "@/hooks/useFulfillment";
import {colors, GUTTER} from "@/theme";

const NO_PICKUP = "Not offered";

/* Delivery or pickup from a store, each with its time. The cart keeps the choice. */
export function StoreOrderType({store, small}: {
  store: Store;
  /* One line instead of two, for grocery stores. */
  small?: boolean;
}) {
  const {profile} = useAuth();
  const {setFulfillmentType} = useCart();
  const delivery = useMarketplace().deliveries.get(store.id);
  /* With an address, wait for the store list's distance: asking Google again costs money. */
  const {type, problems} = useFulfillment(delivery || !profile?.defaultAddress ? store : undefined);
  const ways: {value: FulfillmentType; title: string; time: string; problem: string}[] = [
    {
      value: "delivery",
      title: "Delivery",
      time: delivery?.estimatedTime ?? "To your door",
      problem: problems.delivery || (delivery && !delivery.canDeliver ? "This store is too far away for delivery." : ""),
    },
    {
      value: "pickup",
      title: "Pickup",
      time: store.pickupPreparationMinutes ? `${store.pickupPreparationMinutes} min` : small ? "At the store" : "At the restaurant",
      problem: store.pickupEnabled ? problems.pickup : NO_PICKUP,
    },
  ];
  /* "Not offered" already says it all. */
  const problem = ways.find((way) => way.problem && way.problem !== NO_PICKUP)?.problem;

  return (
    <View style={styles.box}>
      <View accessibilityRole="radiogroup" style={styles.row}>
        {ways.map((way) => {
          const chosen = way.value === type && !way.problem;
          const detail = way.problem === NO_PICKUP ? NO_PICKUP : way.problem ? "Not available" : way.time;
          return (
            <Pressable
              key={way.value}
              accessibilityRole="radio"
              accessibilityLabel={`${way.title}, ${detail}`}
              accessibilityState={{checked: chosen, disabled: Boolean(way.problem)}}
              disabled={Boolean(way.problem)}
              onPress={() => setFulfillmentType(way.value)}
              style={[styles.option, small && styles.smallOption, chosen && styles.chosen]}
            >
              <Text style={[styles.title, small && styles.smallTitle, chosen && styles.chosenTitle, way.problem ? styles.off : null]}>
                {way.title}
              </Text>
              <Text style={[styles.time, small && styles.smallTime, way.problem ? styles.off : null]} numberOfLines={1}>{detail}</Text>
            </Pressable>
          );
        })}
      </View>
      {problem ? <Text style={styles.problem}>{problem}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {gap: 8, paddingHorizontal: GUTTER, paddingBottom: 14},
  row: {flexDirection: "row", padding: 5, borderRadius: 22, backgroundColor: colors.fill},
  option: {
    flex: 1,
    minHeight: 58,
    justifyContent: "center",
    gap: 1,
    paddingHorizontal: 16,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "transparent",
  },
  smallOption: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
  },
  smallTitle: {fontSize: 15, lineHeight: 20},
  smallTime: {flexShrink: 1, fontSize: 13, lineHeight: 18},
  chosen: {backgroundColor: colors.surface, borderColor: colors.border},
  title: {fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.text},
  chosenTitle: {color: colors.primary},
  time: {fontSize: 14, lineHeight: 19, color: colors.text},
  off: {color: colors.muted},
  problem: {fontSize: 14, lineHeight: 20, color: colors.muted},
});
