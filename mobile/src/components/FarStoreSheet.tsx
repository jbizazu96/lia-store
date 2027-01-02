import {formatDistance} from "@shared/delivery/distance";
import type {StoreDelivery} from "@shared/delivery/storeDelivery";
import type {Store} from "@shared/types/store";
import {useRouter} from "expo-router";
import {useIsFocused} from "expo-router/react-navigation";
import {useState} from "react";
import {StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {InfoSheet} from "@/components/InfoSheet";
import {LinkRow} from "@/components/LinkRow";
import {OrderMap} from "@/components/OrderMap";
import {Text} from "@/components/Text";
import {TextLink} from "@/components/TextLink";
import {useCart} from "@/context/CartContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useFulfillment} from "@/hooks/useFulfillment";
import {colors} from "@/theme";

/* Opens by itself on a store that can't deliver here, once per visit and address. */
export function FarStoreSheet({store}: {store: Store}) {
  const delivery = useMarketplace().deliveries.get(store.id);
  return delivery && !delivery.canDeliver ? <Message store={store} delivery={delivery}/> : null;
}

function Message({store, delivery}: {store: Store; delivery: StoreDelivery}) {
  const router = useRouter();
  const focused = useIsFocused();
  const {fulfillmentType, setFulfillmentType} = useCart();
  const {address, problems, prices, failed} = useFulfillment(store);
  const [told, setTold] = useState("");
  const here = address ? `${address.latitude},${address.longitude}` : "";
  const mayPickUp = Boolean(store.pickupEnabled && prices && !problems.pickup);
  /* The buttons depend on pickup, so wait until that is known. */
  const open = Boolean(here) && focused && told !== here && Boolean(prices || failed)
    && !(mayPickUp && fulfillmentType === "pickup");
  const close = () => setTold(here);
  const leave = (go: () => void) => () => {
    close();
    go();
  };
  const otherStores = leave(() => router.dismissTo("/"));

  return (
    <InfoSheet
      open={open}
      title="This store can't deliver to you"
      onClose={close}
      buttons={mayPickUp ? (
        <>
          <Button title="Switch to pickup" onPress={leave(() => setFulfillmentType("pickup"))}/>
          <Button secondary title="Find stores near you" onPress={otherStores}/>
        </>
      ) : (
        <>
          <Button title="Find stores near you" onPress={otherStores}/>
          <Button secondary title="Look around" onPress={close}/>
        </>
      )}
    >
      <View style={styles.map}><OrderMap store={{...store, address: store.formattedAddress ?? ""}} home={address} pickup={false}/></View>
      <Text style={styles.text}>
        {`It is ${formatDistance(delivery.distanceMiles)} away, outside its delivery area. `}
        {mayPickUp ? "You can still order and pick it up at the store." : "You can still look at what it sells."}
      </Text>
      {address ? (
        <LinkRow
          icon="house"
          title="Change your address"
          detail={`${address.street}, ${address.city}`}
          onPress={leave(() => router.push("/address"))}
        />
      ) : null}
      <TextLink
        title="Ask LIA to let you order from this area"
        onPress={leave(() => router.push({pathname: "/request-area", params: {storeId: store.id}}))}
      />
    </InfoSheet>
  );
}

const styles = StyleSheet.create({
  map: {overflow: "hidden", borderRadius: 20, borderWidth: 1, borderColor: colors.border},
  text: {fontSize: 16, lineHeight: 23, color: colors.text},
});
