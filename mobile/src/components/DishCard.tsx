import {getProductImageUrl} from "@shared/product/productImageSelector";
import {promotionService} from "@shared/product/promotionService";
import type {Product} from "@shared/types/product";
import {formatMoney} from "@shared/utils/formatMoney";
import {formatProductName} from "@shared/utils/productDisplay";
import {Image} from "expo-image";
import {useRouter} from "expo-router";
import {memo} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {AddButton} from "@/components/AddButton";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";

/* A restaurant's dish: its photo fills the square, then the name and the price. */
export const DishCard = memo(function DishCard({product, width}: {product: Product; width?: number}) {
  const router = useRouter();
  const soldOut = product.stock <= 0;
  const offer = promotionService.isActive(product.promotion)
    ? promotionService.getLabel(product.promotion)
    : "";
  const price = promotionService.getDiscountedPrice(product.price, product.promotion);
  const onSale = price < product.price;
  return (
    <View style={width ? {width} : styles.fill}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({pathname: "/product/[productId]", params: {productId: product.id}})}
        style={({pressed}) => pressed && styles.pressed}
      >
        <View style={styles.tile}>
          <Image
            source={getProductImageUrl(product, "card") || null}
            style={[styles.photo, soldOut && styles.faded]}
            contentFit="cover"
            transition={120}
            recyclingKey={product.id}
          />
          {offer || soldOut ? (
            <Text style={[styles.badge, soldOut && styles.soldOut]}>{soldOut ? "Sold out" : offer}</Text>
          ) : null}
        </View>
        <Text style={styles.name} numberOfLines={2}>{formatProductName(product.name)}</Text>
        {product.rating && product.reviewCount ? (
          <View style={styles.line}>
            <Icon name="star" size={14} filled color={colors.muted}/>
            <Text style={styles.rating}>{product.rating.toFixed(1)} ({product.reviewCount})</Text>
          </View>
        ) : null}
        <View
          accessible
          accessibilityLabel={onSale
            ? `${formatMoney(price)}, was ${formatMoney(product.price)}`
            : formatMoney(price)}
          style={styles.line}
        >
          <Text style={[styles.price, onSale && styles.sale]}>{formatMoney(price)}</Text>
          {onSale ? <Text style={styles.old}>{formatMoney(product.price)}</Text> : null}
        </View>
      </Pressable>
      {/* Beside the card, not inside it, so screen readers can reach both. */}
      <View pointerEvents="box-none" style={styles.corner}><AddButton product={product}/></View>
    </View>
  );
});

const styles = StyleSheet.create({
  fill: {flex: 1},
  pressed: {opacity: 0.7},
  tile: {aspectRatio: 1, borderRadius: 22, overflow: "hidden", backgroundColor: colors.fill},
  photo: {flex: 1},
  faded: {opacity: 0.5},
  corner: {position: "absolute", top: 0, left: 0, right: 0, aspectRatio: 1},
  badge: {
    position: "absolute",
    top: 10,
    left: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 11,
    overflow: "hidden",
    fontSize: 12,
    fontWeight: "700",
    color: "#ffffff",
    backgroundColor: colors.accent,
  },
  soldOut: {backgroundColor: colors.muted},
  name: {marginTop: 9, fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.text},
  line: {flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2},
  rating: {fontSize: 14, lineHeight: 19, color: colors.muted},
  price: {fontSize: 16, lineHeight: 21, fontWeight: "500", color: colors.text},
  sale: {color: colors.red},
  old: {fontSize: 14, color: colors.muted, textDecorationLine: "line-through"},
});
