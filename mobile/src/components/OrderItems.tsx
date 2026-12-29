import {freeQuantity, lineTotal} from "@shared/product/lineTotal";
import {cartLineKey, type CartItem} from "@shared/types/cart";
import {formatMoney} from "@shared/utils/formatMoney";
import {formatProductName} from "@shared/utils/productDisplay";
import {useState} from "react";
import {StyleSheet, View} from "react-native";
import {ProductTile} from "@/components/ProductTile";
import {Section} from "@/components/Section";
import {Text} from "@/components/Text";
import {TextLink} from "@/components/TextLink";
import {colors} from "@/theme";

/* More than this and the rest waits behind a link. */
const SHOWN = 3;

/* What is being bought, to check before paying. Changes are made in the cart. */
export function OrderItems({items, onEdit}: {items: CartItem[]; onEdit: () => void}) {
  const [all, setAll] = useState(false);
  const shown = all || items.length <= SHOWN + 1 ? items : items.slice(0, SHOWN);
  return (
    <Section icon="shopping-basket" title="Your items" action="Edit" onAction={onEdit}>
      {shown.map((item) => {
        const details = [
          item.size ? `${item.size.value} ${item.size.unit}` : "",
          ...(item.choices ?? []).map((choice) => choice.name),
        ].filter(Boolean).join(", ");
        return (
          <View key={cartLineKey(item)} accessible style={styles.row}>
            <ProductTile imageUrl={item.imageUrl} size={54}/>
            <View style={styles.words}>
              <Text style={styles.name} numberOfLines={2}>
                <Text style={styles.count}>{item.quantity} × </Text>{formatProductName(item.name)}
              </Text>
              {details ? <Text style={styles.detail} numberOfLines={2}>{details}</Text> : null}
              {freeQuantity(item) ? <Text style={styles.free}>{freeQuantity(item)} free</Text> : null}
              {item.specialInstructions ? <Text style={styles.detail}>Note: {item.specialInstructions}</Text> : null}
            </View>
            <Text style={styles.price}>{formatMoney(lineTotal(item))}</Text>
          </View>
        );
      })}
      {shown.length < items.length
        ? <TextLink title={`Show all ${items.length} products`} onPress={() => setAll(true)}/>
        : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: "row", alignItems: "center", gap: 12},
  words: {flex: 1, gap: 1},
  name: {fontSize: 15, lineHeight: 20, fontWeight: "600", color: colors.text},
  count: {fontWeight: "800"},
  detail: {fontSize: 14, lineHeight: 19, color: colors.muted},
  free: {fontSize: 14, lineHeight: 19, fontWeight: "700", color: colors.green},
  price: {fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.text},
});
