import {StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors, GUTTER} from "@/theme";

/* What customers gave the store. Only someone whose order arrived can rate it. */
export function StoreRatings({rating = 0, count}: {rating?: number; count: number}) {
  if (count <= 0) {
    return <View style={styles.card}><Text style={styles.text}>No ratings yet. Customers can rate the store once their order arrives.</Text></View>;
  }
  return (
    <View accessible accessibilityLabel={`${rating.toFixed(1)} of 5 stars, ${count} ${count === 1 ? "rating" : "ratings"}`} style={styles.card}>
      <Text style={styles.number}>{rating.toFixed(1)}</Text>
      <View style={styles.words}>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((star) => {
            const given = star <= Math.round(rating);
            return <Icon key={star} name="star" size={20} filled={given} color={given ? colors.primary : colors.muted}/>;
          })}
        </View>
        <Text style={styles.text}>{count} {count === 1 ? "rating" : "ratings"} from customers whose order arrived</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    marginHorizontal: GUTTER,
    marginTop: 4,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
  },
  number: {fontSize: 38, lineHeight: 46, fontWeight: "800", letterSpacing: -1, color: colors.text},
  words: {flex: 1, gap: 4},
  stars: {flexDirection: "row", gap: 3},
  text: {flexShrink: 1, fontSize: 15, lineHeight: 21, color: colors.muted},
});
