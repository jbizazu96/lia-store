import {promotionService} from "@shared/product/promotionService";
import type {Product} from "@shared/types/product";
import {formatMoney} from "@shared/utils/formatMoney";
import {StyleSheet, View} from "react-native";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

/*
 * The price today, with the usual price crossed out during a sale. On cards
 * the dollars are large and the cents small and raised.
 */
export function Price({product, large}: {product: Product; large?: boolean}) {
  const price = promotionService.getDiscountedPrice(product.price, product.promotion);
  const onSale = price < product.price;
  const text = formatMoney(price);
  const [dollars, cents] = text.replace("$", "").split(".");
  return (
    <View
      accessible
      accessibilityLabel={onSale ? `${text}, was ${formatMoney(product.price)}` : text}
      style={styles.row}
    >
      {large ? <Text style={[styles.large, onSale && styles.sale]}>{text}</Text> : (
        <View style={styles.split}>
          <Text style={[styles.sign, onSale && styles.sale]}>$</Text>
          <Text style={[styles.dollars, onSale && styles.sale]}>{dollars}</Text>
          <Text style={[styles.cents, onSale && styles.sale]}>{cents}</Text>
        </View>
      )}
      {onSale ? <Text style={styles.old}>{formatMoney(product.price)}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 7},
  split: {flexDirection: "row", alignItems: "flex-start"},
  sign: {marginTop: 5, fontSize: 14, lineHeight: 17, fontWeight: "700", color: colors.text},
  dollars: {fontSize: 21, lineHeight: 26, fontWeight: "800", color: colors.text},
  cents: {marginTop: 2, marginLeft: 1, fontSize: 14, lineHeight: 17, fontWeight: "800", color: colors.text},
  large: {fontSize: 26, fontWeight: "800", color: colors.text},
  sale: {color: colors.red},
  old: {fontSize: 13, color: colors.muted, textDecorationLine: "line-through"},
});
