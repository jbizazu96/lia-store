import {formatDistance} from "@shared/delivery/distance";
import {hasValidRouteCoordinates} from "@shared/delivery/routing";
import type {Store} from "@shared/types/store";
import {buildStoreAddress} from "@shared/utils/storeLinks";
import {Image} from "expo-image";
import {Pressable, StyleSheet, View} from "react-native";
import {DirectionsLabel, openDirections} from "@/components/Directions";
import {StreetMap} from "@/components/StreetMap";
import {Text} from "@/components/Text";
import {useMarketplace} from "@/context/MarketplaceContext";
import {colors} from "@/theme";

/* Where the store is, on a map. The whole card opens the phone's own maps for the way there. */
export function StoreMap({store}: {store: Store}) {
  const delivery = useMarketplace().deliveries.get(store.id);
  const address = store.formattedAddress || buildStoreAddress(store);
  if (!address) return null;

  const town = [store.city, [store.state, store.zip].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Directions to ${store.name}, ${address}`}
      accessibilityHint="Opens your maps app"
      onPress={() => openDirections(address)}
      style={({pressed}) => [styles.card, pressed && styles.pressed]}
    >
      {hasValidRouteCoordinates(store) ? (
        <StreetMap
          latitude={store.latitude}
          longitude={store.longitude}
          zoom={14.5}
          style={styles.map}
          pin={(
            <Image
              source={store.logoImageVariants?.small || store.logoUrl || null}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
            />
          )}
        />
      ) : null}
      <View style={styles.place}>
        <View style={styles.words}>
          <Text style={styles.address}>{store.address || address}</Text>
          {store.address && town ? <Text style={styles.detail}>{town}</Text> : null}
          {delivery ? <Text style={styles.detail}>{formatDistance(delivery.distanceMiles)} away</Text> : null}
        </View>
        <DirectionsLabel/>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: "hidden",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: {opacity: 0.8},
  map: {height: 210},
  place: {flexDirection: "row", alignItems: "center", gap: 12, padding: 16},
  words: {flex: 1, gap: 3},
  address: {fontSize: 17, lineHeight: 22, fontWeight: "700", color: colors.text},
  detail: {fontSize: 14, lineHeight: 19, color: colors.muted},
});
