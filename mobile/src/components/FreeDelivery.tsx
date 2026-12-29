import {formatMoney} from "@shared/utils/formatMoney";
import {StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

/* How close the cart is to free delivery, and when it is there. */
export function FreeDelivery({subtotalCents, neededCents, firstOrder}: {
  subtotalCents: number;
  neededCents: number;
  firstOrder?: boolean;
}) {
  const missing = firstOrder ? 0 : Math.max(neededCents - subtotalCents, 0);
  return (
    <View accessible style={[styles.box, !missing && styles.reached]}>
      <View style={styles.line}>
        <Icon name={missing ? "bike" : "check"} size={20} color={missing ? colors.primary : colors.green}/>
        <Text style={[styles.text, !missing && styles.reachedText]}>
          {missing ? `Add ${formatMoney(missing / 100)} for free delivery`
            : firstOrder ? "Free delivery on your first order" : "You have free delivery"}
        </Text>
      </View>
      {missing ? (
        <View style={styles.track}>
          <View style={[styles.done, {width: `${subtotalCents / neededCents * 100}%`}]}/>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {gap: 10, padding: 14, borderRadius: 18, backgroundColor: colors.primarySoft},
  reached: {backgroundColor: colors.greenSoft},
  line: {flexDirection: "row", alignItems: "center", gap: 10},
  text: {flex: 1, fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.text},
  reachedText: {color: colors.green},
  track: {height: 6, overflow: "hidden", borderRadius: 3, backgroundColor: colors.roadLine},
  done: {height: 6, borderRadius: 3, backgroundColor: colors.bright},
});
