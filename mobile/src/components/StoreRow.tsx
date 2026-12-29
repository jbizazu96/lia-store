import type {StoreDelivery} from "@shared/delivery/storeDelivery";
import type {Store} from "@shared/types/store";
import {Image} from "expo-image";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors} from "@/theme";
import {deliverySummary, storeHours, storeTypeLabel} from "@/utils/stores";

/* A store on one line: its logo, name and what matters before opening it. */
export function StoreRow({store, delivery, onPress}: {
  store: Store;
  delivery?: StoreDelivery;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({pressed}) => [styles.row, pressed && styles.pressed]}
    >
      <Image source={store.logoImageVariants?.small || store.logoUrl || null} style={styles.logo} contentFit="cover"/>
      <View style={styles.text}>
        <Text style={styles.name} numberOfLines={1}>{store.name}</Text>
        <Text style={styles.detail} numberOfLines={1}>{storeTypeLabel(store)} · {storeHours(store)}</Text>
        {delivery ? <Text style={styles.detail} numberOfLines={1}>{deliverySummary(delivery)}</Text> : null}
      </View>
      <Icon name="chevron-right" size={20} color={colors.muted}/>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {minHeight: 76, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 8},
  pressed: {opacity: 0.6},
  logo: {width: 60, height: 60, borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.fill},
  text: {flex: 1, gap: 1},
  name: {fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.text},
  detail: {fontSize: 14, lineHeight: 19, color: colors.muted},
});
