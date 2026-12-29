import {getProductImageUrl} from "@shared/product/productImageSelector";
import {promotionService} from "@shared/product/promotionService";
import type {Product} from "@shared/types/product";
import {formatProductName} from "@shared/utils/productDisplay";
import {Image} from "expo-image";
import {useRouter} from "expo-router";
import {memo} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {AddButton} from "@/components/AddButton";
import {Icon} from "@/components/Icon";
import {Price} from "@/components/Price";
import {Text} from "@/components/Text";
import {colors} from "@/theme";
import {stockNote} from "@/utils/stores";

export const ProductCard = memo(function ProductCard({product, width, note}: {
  product: Product;
  width?: number;
  note?: string;
}) {
  const router = useRouter();
  const soldOut = product.stock <= 0;
  const offer = promotionService.isActive(product.promotion)
    ? promotionService.getLabel(product.promotion)
    : "";
  const detail = note || (product.size?.value ? `${product.size.value} ${product.size.unit}` : "");
  const stock = product.storeKind === "restaurant" ? null : stockNote(product.stock);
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
            style={[styles.image, soldOut && styles.faded]}
            contentFit="contain"
            transition={120}
            recyclingKey={product.id}
          />
          {offer || soldOut ? (
            <Text style={[styles.badge, soldOut && styles.soldOut]}>{soldOut ? "Sold out" : offer}</Text>
          ) : null}
        </View>
        <View style={styles.body}>
          <Price product={product}/>
          <Text style={styles.name} numberOfLines={2}>{formatProductName(product.name)}</Text>
          {detail ? <Text style={styles.detail} numberOfLines={1}>{detail}</Text> : null}
          {product.rating && product.reviewCount ? (
            <View style={styles.line}>
              <Icon name="star" size={14} filled/>
              <Text style={styles.detail}>{product.rating.toFixed(1)} ({product.reviewCount})</Text>
            </View>
          ) : null}
          {stock ? (
            <View style={styles.line}>
              <View style={[styles.dot, stock.low && styles.lowDot]}/>
              <Text style={[styles.stock, stock.low && styles.low]} numberOfLines={1}>{stock.text}</Text>
            </View>
          ) : null}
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
  tile: {aspectRatio: 1, padding: 12, borderRadius: 22, overflow: "hidden", backgroundColor: colors.fill},
  image: {flex: 1, mixBlendMode: "multiply"},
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
  body: {gap: 2, paddingTop: 8},
  name: {fontSize: 15, lineHeight: 20, fontWeight: "500", color: colors.text},
  detail: {fontSize: 13, lineHeight: 18, color: colors.muted},
  line: {flexDirection: "row", alignItems: "center", gap: 5},
  dot: {width: 9, height: 9, marginHorizontal: 2, borderRadius: 5, backgroundColor: colors.green},
  lowDot: {backgroundColor: colors.primary},
  stock: {flexShrink: 1, fontSize: 13, lineHeight: 18, fontWeight: "600", color: colors.green},
  low: {color: colors.primary},
});
