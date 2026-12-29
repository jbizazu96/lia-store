import {orderLineTotal} from "@shared/product/lineTotal";
import type {Order, OrderItem} from "@shared/types/order";
import {formatMoney} from "@shared/utils/formatMoney";
import {formatProductName} from "@shared/utils/productDisplay";
import {useLocalSearchParams, useRouter} from "expo-router";
import {useState, type ReactNode} from "react";
import {Alert, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {DeliveryProof} from "@/components/DeliveryProof";
import {FooterScreen} from "@/components/FooterScreen";
import {Icon, type IconName} from "@/components/Icon";
import {LinkRow} from "@/components/LinkRow";
import {Message} from "@/components/Message";
import {OrderMap} from "@/components/OrderMap";
import {OrderRating} from "@/components/OrderRating";
import {OrderStatus} from "@/components/OrderStatus";
import {PageState} from "@/components/PageState";
import {ProductTile} from "@/components/ProductTile";
import {Section} from "@/components/Section";
import {SignInPrompt} from "@/components/SignInPrompt";
import {Steps} from "@/components/Steps";
import {SummaryRow} from "@/components/SummaryRow";
import {Text} from "@/components/Text";
import {TextLink} from "@/components/TextLink";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import {useDeliveryChecks} from "@/hooks/useDeliveryChecks";
import {useLoad} from "@/hooks/useLoad";
import {useOrderDetails} from "@/hooks/useOrderDetails";
import {useSubmit} from "@/hooks/useSubmit";
import {getPickupCode, orderAgain} from "@/services/orders";
import {colors, type} from "@/theme";
import {itemCount} from "@/utils/cart";
import {canRequestRefund, formatDateTime, orderSteps, scheduledTime} from "@/utils/orders";

export default function OrderScreen() {
  const {orderId} = useLocalSearchParams<{orderId: string}>();
  const {status} = useAuth();
  const order = useOrderDetails(orderId);
  useDeliveryChecks(order);
  return (
    <View style={styles.screen}>
      <TopBar title="Your order" subtitle={order?.store.name}/>
      {status !== "ready"
        ? <SignInPrompt message="Sign in to see this order."/>
        : order
          ? <OrderDetails order={order}/>
          : <PageState message={order === null ? "We couldn't find this order." : undefined}/>}
    </View>
  );
}

function OrderDetails({order}: {order: Order}) {
  const router = useRouter();
  const pickup = order.fulfillmentType === "pickup";
  const completed = order.status === "completed";
  const cancelled = order.status === "cancelled";
  const claimed = order.liaInvestigation?.hasRefundClaim;
  const scheduled = scheduledTime(order);
  /* Open by itself once the store accepts, until the customer chooses. */
  const [stepsChoice, setStepsChoice] = useState<boolean>();
  const allSteps = stepsChoice ?? (order.status !== "pending" && !cancelled);
  const params = {orderId: order.id};
  const {pricing} = order;
  return (
    <FooterScreen footer={completed ? <OrderAgain orderId={order.id}/> : null}>
      <View style={styles.card}>
        {cancelled ? null : <OrderMap store={order.store} home={order.customer} pickup={pickup}/>}
        <View accessibilityLiveRegion="polite" style={styles.status}>
          <OrderStatus order={order}/>
          {allSteps ? <View style={styles.steps}><Steps steps={orderSteps(order)}/></View> : null}
          <TextLink title={allSteps ? "Hide the steps" : "See every step and time"} onPress={() => setStepsChoice(!allSteps)}/>
        </View>
      </View>

      {pickup && order.status === "ready_for_pickup" ? <PickupCode orderId={order.id}/> : null}
      {completed ? <OrderRating orderId={order.id} storeName={order.store.name}/> : null}

      <Section title="About this order">
        <Fact icon="store" label={pickup ? "Pick up at" : "Store"}>
          <Text style={styles.name}>{order.store.name}</Text>
          {order.store.address ? <Text style={styles.text}>{order.store.address}</Text> : null}
          {pickup && order.pickup?.instructions ? <Text style={styles.detail}>{order.pickup.instructions}</Text> : null}
        </Fact>
        {pickup ? null : (
          <Fact icon="house" label="Deliver to"><Text style={styles.text}>{order.customer.address}</Text></Fact>
        )}
        {scheduled ? <Fact icon="clock" label="Planned for"><Text style={styles.text}>{scheduled}</Text></Fact> : null}
        <Fact icon="file-text" label="Ordered">
          <Text style={styles.text}>{formatDateTime(order.createdAt)}</Text>
          {order.orderNumber ? <Text selectable style={styles.detail}>{order.orderNumber}</Text> : null}
        </Fact>
      </Section>

      {completed && !pickup ? <DeliveryProof orderId={order.id}/> : null}

      <Section icon="shopping-bag" title={`Items (${itemCount(order.items)})`}>
        {order.items.map((item) => <ItemRow key={item.lineId || item.id} item={item}/>)}
      </Section>

      <Section icon="file-text" title="Payment">
        <SummaryRow label="Items" value={formatMoney(pricing.subtotal)}/>
        {pickup ? null : (
          <SummaryRow
            label={pricing.waivedDeliveryFee ? "Delivery, first order" : "Delivery"}
            value={pricing.deliveryFee ? formatMoney(pricing.deliveryFee) : "Free"}
            before={pricing.waivedDeliveryFee ? formatMoney(pricing.waivedDeliveryFee) : undefined}
          />
        )}
        <SummaryRow label="Service fee" value={formatMoney(pricing.serviceFee)}/>
        <SummaryRow label="Tax" value={formatMoney(pricing.tax)}/>
        {pricing.tip ? <SummaryRow label="Tip" value={formatMoney(pricing.tip)}/> : null}
        <View style={styles.line}/>
        <SummaryRow label="Total" value={formatMoney(pricing.total)} strong/>
      </Section>

      <View style={styles.help}>
        <Text accessibilityRole="header" style={styles.heading}>Need help?</Text>
        {/* The server doesn't take help requests for cancelled orders. */}
        {cancelled ? null : (
          <LinkRow
            icon="help"
            title="Get help with this order"
            detail="Late, missing items or something else"
            onPress={() => router.push({pathname: "/orders/[orderId]/support", params})}
          />
        )}
        {canRequestRefund(order) ? (
          <LinkRow
            icon="credit-card"
            title={claimed ? "Your refund request" : "Ask for a refund"}
            detail={claimed ? "See where it is" : "LIA checks every request"}
            onPress={() => router.push({pathname: "/orders/[orderId]/refund", params})}
          />
        ) : null}
      </View>
    </FooterScreen>
  );
}

function Fact({icon, label, children}: {icon: IconName; label: string; children: ReactNode}) {
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={21} color={colors.primary}/>
      <View style={styles.itemName}>
        <Text style={styles.detail}>{label}</Text>
        {children}
      </View>
    </View>
  );
}

function PickupCode({orderId}: {orderId: string}) {
  const {data, failed, reload} = useLoad(`pickup code ${orderId}`, () => getPickupCode(orderId));
  return (
    <Section icon="lock" title="Your pickup code">
      <Text selectable accessibilityLabel={data?.split("").join(" ")} style={styles.code}>
        {data ?? "• • • • • •"}
      </Text>
      <Text style={styles.detail}>Show this code to the store when you have your order.</Text>
      {failed ? <TextLink title="We couldn't load your code. Try again" onPress={() => void reload()}/> : null}
    </Section>
  );
}

function OrderAgain({orderId}: {orderId: string}) {
  const router = useRouter();
  const cart = useCart();
  const {loading, error, submit} = useSubmit();

  const fillCart = () => void submit(() => "", async () => {
    const {skippedProductNames, ...next} = await orderAgain(orderId);
    cart.replace(next);
    router.push("/cart");
    if (skippedProductNames.length) {
      Alert.alert("Some items aren't available", `Not added: ${skippedProductNames.join(", ")}.`);
    }
  });

  function start() {
    if (cart.items.length === 0) {
      fillCart();
      return;
    }
    Alert.alert("Replace your cart?", "The items in your cart now will be removed.", [
      {text: "Keep my cart", style: "cancel"},
      {text: "Order again", style: "destructive", onPress: fillCart},
    ]);
  }

  return (
    <>
      <Message text={error}/>
      <Button title="Order again" loading={loading} onPress={start}/>
    </>
  );
}

function ItemRow({item}: {item: OrderItem}) {
  const details = [
    item.size?.value ? `${item.size.value} ${item.size.unit}` : "",
    ...(item.choices ?? []).map(({name}) => name),
    item.specialInstructions ? `Note: ${item.specialInstructions}` : "",
  ].filter(Boolean).join(" · ");
  return (
    <View style={styles.item}>
      <ProductTile imageUrl={item.imageUrl} size={60}/>
      <View style={styles.itemName}>
        <Text style={styles.name}>{formatProductName(item.name)}</Text>
        {details ? <Text style={styles.detail}>{details}</Text> : null}
        <Text style={styles.detail}>{item.quantity} × {formatMoney(item.price)}{item.freeQuantity ? ` · ${item.freeQuantity} free` : ""}</Text>
      </View>
      <Text style={styles.name}>{formatMoney(orderLineTotal(item))}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  card: {overflow: "hidden", borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface},
  status: {gap: 12, padding: 16},
  steps: {paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border},
  fact: {flexDirection: "row", gap: 12},
  help: {gap: 10, paddingTop: 4},
  heading: type.heading,
  text: {fontSize: 15, lineHeight: 21, color: colors.text},
  detail: {fontSize: 14, lineHeight: 20, color: colors.muted},
  code: {
    paddingVertical: 14,
    borderRadius: 18,
    overflow: "hidden",
    fontSize: 38,
    lineHeight: 46,
    fontWeight: "800",
    letterSpacing: 6,
    color: colors.primary,
    textAlign: "center",
    backgroundColor: colors.primarySoft,
  },
  line: {height: 1, backgroundColor: colors.border},
  item: {flexDirection: "row", alignItems: "center", gap: 12},
  itemName: {flex: 1, gap: 1},
  name: {fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.text},
});
