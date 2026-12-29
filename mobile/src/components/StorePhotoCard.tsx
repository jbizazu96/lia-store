import {resolveStoreKind} from "@shared/config/storeKinds";
import {formatDistance} from "@shared/delivery/distance";
import type {StoreDelivery} from "@shared/delivery/storeDelivery";
import {getStoreStatus} from "@shared/store/storeSchedule";
import type {Store} from "@shared/types/store";
import {formatMoney} from "@shared/utils/formatMoney";
import {Image} from "expo-image";
import {useRouter} from "expo-router";
import {memo, useState} from "react";
import {FlatList, Pressable, StyleSheet, useWindowDimensions, View} from "react-native";
import {FavoriteButton} from "@/components/FavoriteButton";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {useLoad} from "@/hooks/useLoad";
import {getStorePictureCatalog} from "@/services/catalog";
import {colors, GUTTER} from "@/theme";
import {storePictures} from "@/utils/home";
import {storeHours, storeTypeLabel} from "@/utils/stores";

/* A store as wide as the page: large pictures to swipe, then what it costs and how long it takes. */
export const StorePhotoCard = memo(function StorePhotoCard({store, delivery}: {
  store: Store;
  delivery?: StoreDelivery;
}) {
  const router = useRouter();
  const {isOpen} = getStoreStatus(store.schedule, store.isOpen);
  const open = () => router.push({pathname: "/store/[storeId]", params: {storeId: store.id}});
  return (
    <View style={styles.card}>
      <Pictures key={store.id} store={store} faded={!isOpen} onPress={open}/>
      {isOpen ? null : <Text style={styles.closedLabel}>Closed</Text>}
      <View style={styles.info}>
        <Pressable accessibilityRole="button" onPress={open} style={({pressed}) => [styles.words, pressed && styles.pressed]}>
          <Text style={styles.name} numberOfLines={1}>{store.name}</Text>
          <View style={styles.facts}>
            {store.rating ? (
              <View accessible accessibilityLabel={`Rated ${store.rating.toFixed(1)} out of 5`} style={styles.rating}>
                <Text style={styles.strong}>{store.rating.toFixed(1)}</Text>
                <Icon name="star" size={15} filled/>
                <Text style={styles.detail}>({store.reviewCount ?? 0})</Text>
              </View>
            ) : <Text style={styles.new}>New</Text>}
            <Text style={[styles.detail, styles.rest]} numberOfLines={1}>
              {["", ...(delivery ? [formatDistance(delivery.distanceMiles)] : []),
                ...(delivery?.canDeliver ? [delivery.estimatedTime] : []), storeTypeLabel(store)].join(" · ")}
            </Text>
          </View>
          {delivery ? (
            <Text style={styles.strong}>
              {!delivery.canDeliver ? "Too far for delivery"
                : delivery.deliveryFee ? `${formatMoney(delivery.deliveryFee)} delivery fee` : "Free delivery"}
            </Text>
          ) : null}
          <Text style={[styles.hours, !isOpen && styles.closed]}>{storeHours(store)}</Text>
        </Pressable>
        <FavoriteButton storeId={store.id} storeName={store.name} style={styles.heart}/>
      </View>
    </View>
  );
});

/* The banner first; the products follow once they are loaded. */
function Pictures({store, faded, onPress}: {store: Store; faded: boolean; onPress: () => void}) {
  const width = useWindowDimensions().width - 2 * GUTTER;
  const [shown, setShown] = useState(0);
  const {data} = useLoad(`pictures ${store.id}`, () => getStorePictureCatalog(store.id));
  const pictures = storePictures(store, data ?? []);
  /* Dishes fill the picture; packages are shown whole. */
  const fills = resolveStoreKind(store.storeKind) === "restaurant";
  return (
    /* The words below say everything a screen reader needs. */
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.pictures}>
      <FlatList
        horizontal
        pagingEnabled
        nestedScrollEnabled
        style={faded && styles.faded}
        data={pictures}
        keyExtractor={(url) => url}
        initialNumToRender={1}
        windowSize={3}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={({nativeEvent}) => setShown(Math.round(nativeEvent.contentOffset.x / width))}
        renderItem={({item, index}) => (
          <Pressable onPress={onPress} style={{width}}>
            {index === 0 || fills
              ? <Image source={item} style={styles.picture} contentFit="cover" transition={150}/>
              : <View style={styles.package}><Image source={item} style={styles.packageImage} contentFit="contain" transition={150}/></View>}
          </Pressable>
        )}
      />
      {pictures.length > 1 ? (
        <View pointerEvents="none" style={styles.dots}>
          {pictures.map((url, index) => <View key={url} style={[styles.dot, index === shown && styles.dotShown]}/>)}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {marginBottom: 30},
  pressed: {opacity: 0.6},
  pictures: {aspectRatio: 1.42, borderRadius: 24, overflow: "hidden", backgroundColor: colors.fill},
  /* Closed, as on StoreCard. */
  faded: {opacity: 0.55},
  picture: {width: "100%", height: "100%"},
  package: {width: "100%", height: "100%", paddingHorizontal: 16, paddingTop: 14, paddingBottom: 34, backgroundColor: colors.primarySoft},
  packageImage: {flex: 1, mixBlendMode: "multiply"},
  dots: {
    position: "absolute",
    bottom: 12,
    alignSelf: "center",
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 13,
    backgroundColor: "rgba(43, 26, 16, 0.45)",
  },
  dot: {width: 7, height: 7, borderRadius: 4, backgroundColor: "rgba(255, 255, 255, 0.5)"},
  dotShown: {backgroundColor: "#ffffff"},
  closedLabel: {
    position: "absolute",
    top: 12,
    left: 12,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
    overflow: "hidden",
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
    backgroundColor: "rgba(43, 26, 16, 0.75)",
  },
  info: {flexDirection: "row", alignItems: "flex-start", gap: 6, marginTop: 12},
  words: {flex: 1, gap: 2},
  name: {fontSize: 20, lineHeight: 25, fontWeight: "800", letterSpacing: -0.3, color: colors.text},
  facts: {flexDirection: "row", alignItems: "center"},
  rating: {flexDirection: "row", alignItems: "center", gap: 3},
  rest: {flexShrink: 1},
  strong: {fontSize: 15, lineHeight: 21, fontWeight: "600", color: colors.text},
  detail: {fontSize: 15, lineHeight: 21, color: colors.muted},
  new: {fontSize: 15, lineHeight: 21, fontWeight: "700", color: colors.accent},
  hours: {fontSize: 14, lineHeight: 20, fontWeight: "600", color: colors.green},
  closed: {color: colors.red},
  heart: {position: "relative", top: -6, right: -10},
});
