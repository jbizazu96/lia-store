import type {StoreDelivery} from "@shared/delivery/storeDelivery";
import {getStoreStatus} from "@shared/store/storeSchedule";
import type {Store} from "@shared/types/store";
import {Image} from "expo-image";
import {useRouter} from "expo-router";
import {memo} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {FavoriteButton} from "@/components/FavoriteButton";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";
import {deliverySummary, storeHours, storeTypeLabel} from "@/utils/stores";

/* A store in a row that scrolls sideways. Full pages use StorePhotoCard. */
export const StoreCard = memo(function StoreCard({store, delivery, width}: {
  store: Store;
  delivery?: StoreDelivery;
  width: number;
}) {
  const router = useRouter();
  const {isOpen} = getStoreStatus(store.schedule, store.isOpen);
  return (
    <View style={{width}}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({pathname: "/store/[storeId]", params: {storeId: store.id}})}
        style={({pressed}) => pressed && styles.pressed}
      >
        <Image
          source={store.bannerImageVariants?.medium || store.bannerUrl || store.logoUrl || null}
          style={[styles.banner, !isOpen && styles.closedBanner]}
          contentFit="cover"
          transition={150}
          recyclingKey={store.id}
        />
        <View style={styles.titleRow}>
          <Text style={styles.name} numberOfLines={1}>{store.name}</Text>
          {store.rating ? (
            <View
              accessible
              accessibilityLabel={`Rated ${store.rating.toFixed(1)} out of 5`}
              style={styles.rating}
            >
              <Icon name="star" size={15} filled/>
              <Text style={styles.ratingText}>{store.rating.toFixed(1)}</Text>
            </View>
          ) : <Text style={styles.new}>New</Text>}
        </View>
        <Text style={styles.detail} numberOfLines={1}>
          {storeTypeLabel(store)} · <Text style={!isOpen && styles.closed}>{storeHours(store)}</Text>
        </Text>
        {delivery ? <Text style={styles.delivery} numberOfLines={1}>{deliverySummary(delivery)}</Text> : null}
      </Pressable>
      <FavoriteButton storeId={store.id} storeName={store.name}/>
    </View>
  );
});

const styles = StyleSheet.create({
  pressed: {opacity: 0.7},
  banner: {aspectRatio: 1.96, borderRadius: 22, backgroundColor: colors.fill},
  closedBanner: {opacity: 0.55},
  titleRow: {flexDirection: "row", alignItems: "center", gap: 10, marginTop: 11},
  name: {flex: 1, fontSize: 17, lineHeight: 22, fontWeight: "700", color: colors.text},
  rating: {flexDirection: "row", alignItems: "center", gap: 4},
  ratingText: {fontSize: 14, fontWeight: "700", color: colors.text},
  new: {fontSize: 14, fontWeight: "700", color: colors.accent},
  detail: {marginTop: 2, fontSize: 14, lineHeight: 19, color: colors.muted},
  closed: {fontWeight: "600", color: colors.red},
  delivery: {marginTop: 2, fontSize: 14, lineHeight: 19, fontWeight: "600", color: colors.text},
});
