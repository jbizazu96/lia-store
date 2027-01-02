import type {Store} from "@shared/types/store";
import {Image} from "expo-image";
import {useRouter} from "expo-router";
import {useMemo} from "react";
import {Pressable, StyleSheet, useWindowDimensions, View} from "react-native";
import {FavoriteButton} from "@/components/FavoriteButton";
import {Heading} from "@/components/Heading";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useCatalogs} from "@/hooks/useCatalogs";
import {colors, GUTTER} from "@/theme";
import {salesNear} from "@/utils/home";
import {splitStores} from "@/utils/stores";

const GAP = 14;

/* The stores with a sale that deliver here, below the notifications. Without sales, the stores nearby. */
export function NotificationDeals() {
  const router = useRouter();
  const width = (useWindowDimensions().width - 2 * GUTTER - GAP) / 2;
  const {deliveries} = useMarketplace();
  const {catalogs} = useCatalogs();
  const {sales, near} = useMemo(() => {
    const nearby = splitStores((catalogs ?? []).map(({store}) => store), deliveries).near;
    const ids = new Set(nearby.map(({id}) => id));
    return {near: nearby, sales: salesNear((catalogs ?? []).filter(({store}) => ids.has(store.id)))};
  }, [catalogs, deliveries]);

  const stores: {store: Store; offer?: string}[] = sales.length ? sales : near.map((store) => ({store}));
  if (!stores.length) return null;
  const known = deliveries.size > 0;
  const title = sales.length ? known ? "Deals near you" : "Deals today" : known ? "Stores near you" : "Stores";
  return (
    <View style={styles.section}>
      <Heading title={title}/>
      <View style={styles.grid}>
        {stores.map(({store, offer}) => (
          <StoreTile
            key={store.id}
            store={store}
            offer={offer}
            width={width}
            onPress={() => router.push({pathname: offer ? "/store/[storeId]/sale" : "/store/[storeId]", params: {storeId: store.id}})}
          />
        ))}
      </View>
    </View>
  );
}

function StoreTile({store, offer, width, onPress}: {store: Store; offer?: string; width: number; onPress: () => void}) {
  const picture = store.logoImageVariants?.medium || store.logoUrl || store.bannerImageVariants?.medium || store.bannerUrl;
  const rating = store.rating ? store.rating.toFixed(1) : "";
  return (
    <View style={{width}}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[store.name, rating && `Rated ${rating} out of 5`, offer].filter(Boolean).join(", ")}
        onPress={onPress}
        style={({pressed}) => [styles.tile, pressed && styles.pressed]}
      >
        <Image source={picture || null} style={[styles.picture, {height: width}]} contentFit="cover" transition={120}/>
        <Text style={styles.name} numberOfLines={2}>{store.name}</Text>
        {rating ? (
          <View style={styles.rating}>
            <Text style={styles.ratingText}>{rating}</Text>
            <Icon name="star" size={14} filled color={colors.muted}/>
            {store.reviewCount ? <Text style={styles.ratingText}>({store.reviewCount})</Text> : null}
          </View>
        ) : null}
        {offer ? <Text style={styles.offer} numberOfLines={1}>{offer}</Text> : null}
      </Pressable>
      {/* Beside the name, just below the picture. */}
      <FavoriteButton storeId={store.id} storeName={store.name} style={{top: width, right: -8}}/>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {paddingTop: 16},
  grid: {flexDirection: "row", flexWrap: "wrap", columnGap: GAP, rowGap: 24, paddingHorizontal: GUTTER, paddingTop: 6},
  tile: {gap: 4},
  pressed: {opacity: 0.7},
  picture: {borderRadius: 20, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.fill},
  name: {marginTop: 6, paddingRight: 36, fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.text},
  rating: {flexDirection: "row", alignItems: "center", gap: 4},
  ratingText: {fontSize: 14, lineHeight: 19, color: colors.muted},
  offer: {
    alignSelf: "flex-start",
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
});
