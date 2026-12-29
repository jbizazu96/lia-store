import {useRouter} from "expo-router";
import {Pressable, StyleSheet, View} from "react-native";
import {FloatingBar} from "@/components/FloatingBar";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {useCart} from "@/context/CartContext";
import {colors, FLOATING_SHADOW} from "@/theme";
import {itemCount} from "@/utils/cart";

/* Search floating over the bottom of a store, with the cart beside it once it has something. */
export function StoreSearchBar({storeId}: {storeId: string}) {
  const router = useRouter();
  const count = itemCount(useCart().items);
  const items = `${count} ${count === 1 ? "item" : "items"}`;
  return (
    <FloatingBar>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="search"
          accessibilityLabel="Search this store"
          onPress={() => router.push({pathname: "/store/[storeId]/search", params: {storeId}})}
          style={({pressed}) => [styles.pill, styles.search, pressed && styles.pressed]}
        >
          <Icon name="search" size={24}/>
          <Text style={styles.searchText} numberOfLines={1}>{count ? "Search" : "Search this store"}</Text>
          {/* As wide as the icon, so the words are in the middle. */}
          <View style={styles.balance}/>
        </Pressable>
        {count ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View cart, ${items}`}
            onPress={() => router.push("/cart")}
            style={({pressed}) => [styles.pill, styles.cart, pressed && styles.pressed]}
          >
            <Icon name="shopping-bag" size={24} color="#ffffff"/>
            <View>
              <Text style={styles.count}>{items}</Text>
              <Text style={styles.view}>View cart</Text>
            </View>
          </Pressable>
        ) : null}
      </View>
    </FloatingBar>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: "row", gap: 8},
  pill: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 17,
    borderRadius: 28,
    boxShadow: FLOATING_SHADOW,
  },
  search: {flex: 1, backgroundColor: "rgba(255, 255, 255, 0.96)"},
  searchText: {flex: 1, fontSize: 16, fontWeight: "700", color: colors.text, textAlign: "center"},
  balance: {width: 24},
  cart: {backgroundColor: colors.bright},
  count: {fontSize: 16, lineHeight: 20, fontWeight: "800", color: "#ffffff", textAlign: "center"},
  view: {fontSize: 14, lineHeight: 17, fontWeight: "700", color: "#ffffff", textAlign: "center"},
  pressed: {opacity: 0.7},
});
