import type {FulfillmentType} from "@shared/types/fulfillment";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon, type IconName} from "@/components/Icon";
import {Text} from "@/components/Text";
import {useCart} from "@/context/CartContext";
import {colors} from "@/theme";

const TYPES: [FulfillmentType, string, IconName][] = [
  ["delivery", "Delivery", "bike"],
  ["pickup", "Pickup", "store"],
];

/* Delivery or pickup, with the reason when one of them isn't possible. */
export function OrderTypePicker({type, problems}: {
  type: FulfillmentType;
  problems: Record<FulfillmentType, string>;
}) {
  const {setFulfillmentType} = useCart();
  const problem = problems[type] || problems.delivery || problems.pickup;
  return (
    <View style={styles.box}>
      <View accessibilityRole="radiogroup" style={styles.row}>
        {TYPES.map(([value, title, icon]) => {
          const chosen = value === type;
          return (
            <Pressable
              key={value}
              accessibilityRole="radio"
              accessibilityLabel={title}
              accessibilityState={{checked: chosen}}
              onPress={() => setFulfillmentType(value)}
              style={[styles.option, chosen && styles.chosen]}
            >
              <Icon name={icon} size={20} color={chosen ? "#ffffff" : colors.muted}/>
              <Text style={[styles.title, chosen && styles.chosenTitle]}>{title}</Text>
            </Pressable>
          );
        })}
      </View>
      {problem ? <Text style={styles.problem}>{problem}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {gap: 8},
  row: {flexDirection: "row", gap: 4, padding: 4, borderRadius: 20, backgroundColor: colors.fill},
  option: {
    flex: 1,
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 16,
  },
  chosen: {backgroundColor: colors.primary},
  title: {fontSize: 16, fontWeight: "700", color: colors.muted},
  chosenTitle: {color: "#ffffff"},
  problem: {fontSize: 14, lineHeight: 20, color: colors.muted},
});
