import type {Store} from "@shared/types/store";
import {formatMoney} from "@shared/utils/formatMoney";
import {useRouter} from "expo-router";
import {StyleSheet, View} from "react-native";
import {LinkRow} from "@/components/LinkRow";
import {StoreMap} from "@/components/StoreMap";
import {Text} from "@/components/Text";
import {useAuth} from "@/context/AuthContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useFulfillment} from "@/hooks/useFulfillment";
import {colors, GUTTER} from "@/theme";

/* What the chosen way means: where it is delivered and for how much, or where and when to pick it up. */
export function OrderTypeInfo({store}: {store: Store}) {
  const router = useRouter();
  const {status, profile} = useAuth();
  const delivery = useMarketplace().deliveries.get(store.id);
  const address = status === "ready" ? profile?.defaultAddress : undefined;
  /* With an address, wait for the store list's distance: asking Google again costs money. */
  const {type} = useFulfillment(delivery || !address ? store : undefined);

  if (type === "pickup") {
    return (
      <View style={styles.box}>
        <Text style={styles.title}>Pick up your order at</Text>
        <StoreMap store={store}/>
        <Text style={styles.text}>
          {store.pickupPreparationMinutes ? `Ready in about ${store.pickupPreparationMinutes} min. ` : ""}No delivery fee.
          {store.pickupInstructions ? ` ${store.pickupInstructions}` : ""}
        </Text>
      </View>
    );
  }
  const fee = delivery?.canDeliver
    ? `${delivery.deliveryFee ? `${formatMoney(delivery.deliveryFee)} delivery` : "Free delivery"}, in ${delivery.estimatedTime}`
    : undefined;
  return (
    <View style={styles.box}>
      <LinkRow
        icon="house"
        title={address ? `To ${address.street}` : status === "ready" ? "Add your address" : "Sign in to add an address"}
        detail={address ? fee : "To see the delivery time and price"}
        onPress={() => router.push("/address")}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {gap: 10, paddingHorizontal: GUTTER, paddingBottom: 14},
  title: {fontSize: 17, lineHeight: 22, fontWeight: "700", color: colors.text},
  text: {fontSize: 15, lineHeight: 21, color: colors.muted},
});
