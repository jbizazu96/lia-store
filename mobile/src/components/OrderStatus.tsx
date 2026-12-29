import type {Order, OrderStatus as Status} from "@shared/types/order";
import {StyleSheet, View} from "react-native";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";
import {isOrderActive, orderStages, orderStatusLabel, orderStatusText} from "@/utils/orders";

const ICONS: Record<Status, IconName> = {
  pending: "clock",
  accepted: "check",
  preparing: "shopping-bag",
  ready_for_pickup: "shopping-bag",
  out_for_delivery: "bike",
  completed: "check",
  cancelled: "close",
};

/* Where an order is, in words. While it is on its way, also how far it is. */
export function OrderStatus({order}: {order: Order}) {
  const {status, fulfillmentType} = order;
  const active = isOrderActive(order);
  const color = active ? colors.primary : status === "cancelled" ? colors.red : colors.green;
  const background = active ? colors.primarySoft : status === "cancelled" ? colors.redSoft : colors.greenSoft;
  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <View style={[styles.circle, {backgroundColor: background}]}>
          <Icon name={ICONS[status] ?? "clock"} size={23} color={color}/>
        </View>
        <View style={styles.words}>
          <Text style={[styles.title, {color}]}>{orderStatusLabel(status, fulfillmentType)}</Text>
          <Text style={styles.text}>{orderStatusText(order)}</Text>
        </View>
      </View>
      {active ? <Stages order={order}/> : null}
    </View>
  );
}

/* The four parts of every order, each with its name, filled up to today. */
function Stages({order}: {order: Order}) {
  const {titles, current} = orderStages(order);
  return (
    <View
      accessible
      accessibilityLabel={`Step ${current + 1} of ${titles.length}, ${titles[current]}`}
      style={styles.stages}
    >
      {titles.map((title, index) => (
        <View key={title} style={styles.stage}>
          <View style={[styles.bar, index <= current && styles.barDone]}/>
          <Text
            style={[styles.stageTitle, index <= current && styles.reached, index === current && styles.now]}
            numberOfLines={1}
          >
            {title}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {gap: 14},
  row: {flexDirection: "row", gap: 12},
  circle: {width: 46, height: 46, alignItems: "center", justifyContent: "center", borderRadius: 23},
  words: {flex: 1, gap: 2, justifyContent: "center"},
  title: {fontSize: 19, lineHeight: 24, fontWeight: "800", letterSpacing: -0.2},
  text: {fontSize: 15, lineHeight: 21, color: colors.text},
  stages: {flexDirection: "row", gap: 6},
  stage: {flex: 1, gap: 6},
  bar: {height: 6, borderRadius: 3, backgroundColor: colors.border},
  barDone: {backgroundColor: colors.bright},
  stageTitle: {fontSize: 13, lineHeight: 17, color: colors.muted},
  reached: {color: colors.text},
  now: {fontWeight: "800"},
});
