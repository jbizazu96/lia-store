import {FlashList} from "@shopify/flash-list";
import type {Order} from "@shared/types/order";
import {formatMoney} from "@shared/utils/formatMoney";
import {useRouter} from "expo-router";
import {Image} from "expo-image";
import {useMemo} from "react";
import {ActivityIndicator, Pressable, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {OrderStatus} from "@/components/OrderStatus";
import {PageState} from "@/components/PageState";
import {SignInPrompt} from "@/components/SignInPrompt";
import {TabScreen} from "@/components/TabScreen";
import {Text} from "@/components/Text";
import {useAuth} from "@/context/AuthContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useTabBarScroll, useTabBarSpace} from "@/context/TabBarContext";
import {useOrders} from "@/hooks/useOrders";
import {colors, GUTTER, type} from "@/theme";
import {itemCount} from "@/utils/cart";
import {formatDateTime, isOrderActive, scheduledTime} from "@/utils/orders";

type Row = {heading: string} | {order: Order};

/* Orders on their way first, then the ones that ended. */
function toRows(orders: Order[]): Row[] {
  const group = (heading: string, members: Order[]): Row[] =>
    members.length ? [{heading}, ...members.map((order) => ({order}))] : [];
  return [
    ...group("In progress", orders.filter(isOrderActive)),
    ...group("Past orders", orders.filter((order) => !isOrderActive(order))),
  ];
}

export default function OrdersScreen() {
  const {status, user} = useAuth();
  return (
    <TabScreen title="Orders">
      {status === "ready" && user
        ? <OrderList key={user.uid} uid={user.uid}/>
        : <SignInPrompt message="Sign in to see your orders."/>}
    </TabScreen>
  );
}

function OrderList({uid}: {uid: string}) {
  const {orders, failed, hasMore, loadMore, retry} = useOrders(uid);
  const onScroll = useTabBarScroll();
  const space = useTabBarSpace();
  const rows = useMemo(() => toRows(orders ?? []), [orders]);
  if (!orders) {
    return failed ? <PageState message="We couldn't load your orders." onRetry={retry}/> : <PageState/>;
  }
  return (
    <FlashList
      data={rows}
      keyExtractor={(row) => "heading" in row ? row.heading : row.order.id}
      getItemType={(row) => "heading" in row ? "heading" : isOrderActive(row.order) ? "active" : "past"}
      renderItem={({item}) => "heading" in item
        ? <Text accessibilityRole="header" style={styles.heading}>{item.heading}</Text>
        : <OrderCard order={item.order}/>}
      contentContainerStyle={[styles.list, {paddingBottom: space}]}
      onScroll={onScroll}
      scrollEventThrottle={16}
      onEndReached={() => void loadMore()}
      onEndReachedThreshold={0.5}
      ListEmptyComponent={<PageState icon="shopping-bag" message="No orders yet. Your orders will show here."/>}
      ListFooterComponent={hasMore ? <ActivityIndicator color={colors.primary} style={styles.loading}/> : null}
    />
  );
}

function OrderCard({order}: {order: Order}) {
  const router = useRouter();
  const store = useMarketplace().stores?.find(({id}) => id === order.store.id);
  const count = itemCount(order.items);
  const scheduled = isOrderActive(order) ? scheduledTime(order) : "";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint="Opens the order"
      onPress={() => router.push({pathname: "/orders/[orderId]", params: {orderId: order.id}})}
      style={({pressed}) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.row}>
        <Image source={store?.logoImageVariants?.small || store?.logoUrl || null} style={styles.logo} contentFit="cover"/>
        <View style={styles.fill}>
          <Text style={styles.store} numberOfLines={2}>{order.store.name}</Text>
          <Text style={styles.detail}>
            {order.fulfillmentType === "pickup" ? "Pickup" : "Delivery"} · {formatDateTime(order.createdAt)}
          </Text>
        </View>
      </View>

      <OrderStatus order={order}/>
      {scheduled ? <Text style={styles.text}><Text style={styles.strong}>Planned for</Text> {scheduled}</Text> : null}

      <View style={styles.bottom}>
        <Text style={[styles.text, styles.fill]}>
          <Text style={styles.total}>{formatMoney(order.pricing.total)}</Text>
          {`  ·  ${count} ${count === 1 ? "item" : "items"}`}
        </Text>
        <Text style={styles.open}>See order</Text>
        <Icon name="chevron-right" size={18} color={colors.primary}/>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {paddingHorizontal: GUTTER},
  loading: {padding: 20},
  heading: {...type.heading, paddingTop: 10, paddingBottom: 12},
  card: {
    gap: 16,
    marginBottom: 16,
    padding: 16,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    boxShadow: "0px 4px 14px rgba(15, 23, 42, 0.07)",
  },
  pressed: {opacity: 0.7},
  row: {flexDirection: "row", alignItems: "center", gap: 12},
  fill: {flex: 1},
  logo: {width: 46, height: 46, borderRadius: 14, backgroundColor: colors.fill},
  store: {fontSize: 17, lineHeight: 22, fontWeight: "800", letterSpacing: -0.2, color: colors.text},
  text: {fontSize: 15, lineHeight: 21, color: colors.text},
  strong: {fontWeight: "700"},
  detail: {fontSize: 14, lineHeight: 20, color: colors.muted},
  bottom: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingTop: 13,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  total: {fontSize: 18, fontWeight: "800"},
  open: {fontSize: 15, fontWeight: "700", color: colors.primary},
});
