import {quoteOrder, type OrderPricing, type OrderQuote} from "@shared/delivery/orderQuote";
import {formatDistance} from "@shared/delivery/distance";
import type {CartItem} from "@shared/types/cart";
import type {FulfillmentType} from "@shared/types/fulfillment";
import {formatMoney} from "@shared/utils/formatMoney";
import {StyleSheet, View} from "react-native";
import {Section} from "@/components/Section";
import {SummaryRow} from "@/components/SummaryRow";
import {Text} from "@/components/Text";
import {TextLink} from "@/components/TextLink";
import {colors} from "@/theme";
import {cartTotalCents, itemCount, savingsCents} from "@/utils/cart";

const money = (cents: number) => formatMoney(cents / 100);

/* What the order costs, line by line, in the cart and at checkout. Tap a fee to read what it is for. */
export function CartSummary({items, type, subtotal, prices, quote, guest, failed, reload, checkout}: {
  items: CartItem[];
  type: FulfillmentType;
  subtotal: number;
  prices: OrderPricing | null | undefined;
  quote: OrderQuote | null;
  /* Not signed in: the fees aren't known yet. */
  guest?: boolean;
  failed: boolean;
  reload: () => unknown;
  /* At checkout the tax and the tip are known too. */
  checkout?: {tax: string; tipCents: number; totalCents: number};
}) {
  const savings = savingsCents(items);
  const distance = prices?.distanceMiles ?? null;
  const small = prices ? quoteOrder("delivery", 0, prices) : null;
  const usualDelivery = small ? small.deliveryFeeCents + small.waivedDeliveryFeeCents : 0;
  const freeFrom = prices ? money(prices.store.policy.freeDeliveryMinimumCents) : "";
  return (
    <Section icon="file-text" title="Order summary">
      <SummaryRow
        label={`Items (${itemCount(items)})`}
        value={money(subtotal)}
        before={savings ? money(subtotal + savings) : undefined}
      />
      {quote && type === "delivery" ? (
        <SummaryRow
          label="Delivery fee"
          value={distance === null ? "Needs your address" : quote.deliveryFeeCents ? money(quote.deliveryFeeCents) : "Free"}
          before={distance !== null && !quote.deliveryFeeCents && usualDelivery ? money(usualDelivery) : undefined}
          info={`Pays for bringing your order to you. It depends on the drive from the store${
            distance === null ? "" : `, ${formatDistance(distance)} to your address`}. ${prices?.firstOrder
            ? "On your first order, LIA pays it for you."
            : `Delivery is free when your items come to ${freeFrom} or more.`}`}
        />
      ) : null}
      {quote ? (
        <SummaryRow
          label="Service fee"
          value={money(quote.serviceFeeCents)}
          info="Helps LIA run the app, process your payment and answer you when you need help. It depends on the price of your items."
        />
      ) : null}
      <SummaryRow
        label="Sales tax"
        value={checkout?.tax ?? "At checkout"}
        info={`Depends on what you buy and where you receive it. ${checkout
          ? "This is an estimate; you see the final amount before you pay."
          : "You see it at checkout, before you pay."}`}
      />
      {checkout && type === "delivery" ? <SummaryRow label="Driver tip" value={money(checkout.tipCents)}/> : null}
      {quote ? (
        <>
          <View style={styles.line}/>
          <SummaryRow
            label={checkout ? "Total" : "Total before tax"}
            value={money(checkout?.totalCents ?? cartTotalCents(type, subtotal, quote, distance))}
            strong
          />
        </>
      ) : guest ? (
        <Text style={styles.text}>You will see the fees and the total before you pay.</Text>
      ) : failed ? (
        <TextLink title="We couldn't load the fees. Try again" onPress={() => void reload()}/>
      ) : <Text style={styles.text}>Loading the fees…</Text>}
      {savings ? <Text style={styles.savings}>You save {money(savings)} on sale items</Text> : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  line: {height: 1, backgroundColor: colors.border},
  text: {fontSize: 14, lineHeight: 20, color: colors.muted},
  savings: {fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.green},
});
