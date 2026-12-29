import {quoteOrder} from "@shared/delivery/orderQuote";
import type {Store} from "@shared/types/store";
import {formatMoney} from "@shared/utils/formatMoney";
import {useState, type ReactNode} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {InfoSheet} from "@/components/InfoSheet";
import {SummaryRow} from "@/components/SummaryRow";
import {Text} from "@/components/Text";
import {useAuth} from "@/context/AuthContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useFulfillment} from "@/hooks/useFulfillment";
import {colors} from "@/theme";

const money = (cents: number) => formatMoney(cents / 100);

/* A link on a store's banner that explains its prices and LIA's fees. */
export function PricingFees({store}: {store: Store}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        accessibilityRole="button"
        hitSlop={{top: 12, bottom: 8, left: 12, right: 6}}
        onPress={() => setOpen(true)}
        style={({pressed}) => [styles.link, pressed && styles.pressed]}
      >
        <Icon name="info" size={17} color="#ffffff"/>
        <Text style={styles.linkText}>Pricing & fees</Text>
      </Pressable>
      <InfoSheet open={open} title="Pricing & fees" onClose={() => setOpen(false)}><Prices store={store}/></InfoSheet>
    </>
  );
}

function Prices({store}: {store: Store}) {
  const {profile} = useAuth();
  const delivery = useMarketplace().deliveries.get(store.id);
  /* With an address, wait for the store list's distance: asking Google again costs money. */
  const {prices, problems} = useFulfillment(delivery || !profile?.defaultAddress ? store : undefined);
  const policy = prices?.store.policy;
  /* Pickup always uses LIA's default prices, as checkout does. */
  const pickup = store.pickupEnabled && prices?.defaultPolicy.pickupEnabled ? prices.defaultPolicy : null;
  const quote = prices && prices.distanceMiles !== null && !problems.delivery ? quoteOrder("delivery", 0, prices) : null;
  return (
    <>
      <Part title="Item prices" text="Stores set the prices shown in LIA. They may differ from the prices in the physical store and can change before checkout."/>
      <Part title="Delivery fee" text="Based on the driving distance to your address.">
        {problems.delivery ? <Text style={styles.text}>{problems.delivery}</Text> : null}
        {quote ? (
          <SummaryRow
            label="To your address"
            value={quote.deliveryFeeCents ? money(quote.deliveryFeeCents) : "Free"}
            before={quote.waivedDeliveryFeeCents ? money(quote.waivedDeliveryFeeCents) : undefined}
          />
        ) : null}
        {quote?.waivedDeliveryFeeCents
          ? <Text style={styles.text}>This is your first order, so LIA pays the delivery fee.</Text>
          : null}
        {quote?.deliveryFeeCents && policy ? (
          <SummaryRow label="Free delivery" value={`Orders of ${money(policy.freeDeliveryMinimumCents)} or more`}/>
        ) : null}
      </Part>
      <Part title="Service fee" text="Supports ordering, payment processing and customer service. It is a share of your items' price, shown at checkout."/>
      {policy ? (
        <Part title="Minimum order">
          <SummaryRow label="Delivery" value={money(policy.defaultMinimumOrderCents)}/>
          {pickup ? <SummaryRow label="Pickup" value={money(pickup.pickupMinimumOrderCents)}/> : null}
        </Part>
      ) : null}
      <Part title="Taxes and tip" text="Taxes are calculated at checkout. Tips for the driver are optional and separate from LIA's fees. You see the final total before you pay."/>
    </>
  );
}

function Part({title, text, children}: {title: string; text?: string; children?: ReactNode}) {
  return (
    <View style={styles.part}>
      <Text accessibilityRole="header" style={styles.heading}>{title}</Text>
      {text ? <Text style={styles.text}>{text}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  link: {flexDirection: "row", alignItems: "center", gap: 6},
  linkText: {fontSize: 15, lineHeight: 20, fontWeight: "600", color: "#ffffff", textDecorationLine: "underline"},
  pressed: {opacity: 0.6},
  part: {gap: 5},
  heading: {fontSize: 16, lineHeight: 21, fontWeight: "800", color: colors.text},
  text: {fontSize: 15, lineHeight: 21, color: colors.muted},
});
