import type {StoreDelivery} from "@shared/delivery/storeDelivery";
import {getProductImageUrl} from "@shared/product/productImageSelector";
import {getStoreStatus} from "@shared/store/storeSchedule";
import type {Product} from "@shared/types/product";
import {formatProductName} from "@shared/utils/productDisplay";
import {Image} from "expo-image";
import {useRouter} from "expo-router";
import {memo} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Price} from "@/components/Price";
import {Text} from "@/components/Text";
import {colors} from "@/theme";
import type {StoreSaleCard} from "@/utils/home";

/* A store with a sale: its logo and offer, then up to three products. Opens everything it has on sale. */
export const SaleCard = memo(function SaleCard({sale: {store, offer, products}, delivery, width}: {
  sale: StoreSaleCard;
  delivery?: StoreDelivery;
  width: number;
}) {
  const router = useRouter();
  const {isOpen} = getStoreStatus(store.schedule, store.isOpen);
  const time = isOpen ? delivery?.estimatedTime : "Closed";
  /* One large product with two small ones beside it, or one or two large ones. */
  const [large, small] = products.length === 3 ? [products.slice(0, 1), products.slice(1)] : [products, []];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[store.name, time, offer].filter(Boolean).join(", ")}
      accessibilityHint="Shows everything this store has on sale"
      onPress={() => router.push({pathname: "/store/[storeId]/sale", params: {storeId: store.id}})}
      style={({pressed}) => [styles.card, {width}, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        <Image source={store.logoImageVariants?.small || store.logoUrl || null} style={styles.logo} contentFit="cover"/>
        <View style={styles.store}>
          <Text style={styles.name} numberOfLines={1}>{store.name}</Text>
          <View style={styles.line}>
            {time ? <Text style={[styles.time, !isOpen && styles.closed]}>{time}</Text> : null}
            <Text style={styles.offer} numberOfLines={1}>{offer}</Text>
          </View>
        </View>
        <Icon name="chevron-right" size={20}/>
      </View>
      <View style={styles.products}>
        {large.map((product) => (
          <View key={product.id} style={styles.column}>
            <Picture product={product} large/>
            <Price product={product}/>
            <Text style={styles.product} numberOfLines={2}>{formatProductName(product.name)}</Text>
          </View>
        ))}
        {small.length ? (
          <View style={[styles.column, styles.smallColumn]}>
            {small.map((product) => (
              <View key={product.id} style={styles.small}>
                <Picture product={product}/>
                <Price product={product}/>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
});

function Picture({product, large}: {product: Product; large?: boolean}) {
  return (
    <View style={[styles.tile, large ? styles.largeTile : styles.smallTile]}>
      <Image
        source={getProductImageUrl(product, "card") || null}
        style={styles.image}
        contentFit="contain"
        transition={120}
        recyclingKey={product.id}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {gap: 12, padding: 12, borderRadius: 22, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface},
  pressed: {opacity: 0.7},
  top: {flexDirection: "row", alignItems: "center", gap: 10},
  logo: {width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.fill},
  store: {flex: 1, gap: 2},
  name: {fontSize: 17, lineHeight: 22, fontWeight: "700", color: colors.text},
  line: {flexDirection: "row", alignItems: "center", gap: 7},
  time: {fontSize: 14, lineHeight: 19, color: colors.muted},
  closed: {fontWeight: "600", color: colors.red},
  offer: {
    flexShrink: 1,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 11,
    overflow: "hidden",
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "700",
    color: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  products: {flexDirection: "row", gap: 10},
  column: {flex: 1, gap: 4},
  smallColumn: {gap: 8},
  small: {flex: 1, gap: 4},
  tile: {padding: 8, borderRadius: 16, overflow: "hidden", backgroundColor: colors.fill},
  largeTile: {height: 136},
  smallTile: {flex: 1, minHeight: 66},
  image: {flex: 1, mixBlendMode: "multiply"},
  product: {fontSize: 14, lineHeight: 19, color: colors.muted},
});
