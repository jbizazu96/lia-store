import {Image} from "expo-image";
import {useRouter} from "expo-router";
import {Pressable, ScrollView, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {colors, GUTTER} from "@/theme";
import type {HomeCategory} from "@/utils/home";

const TINTS = ["#e6f3dc", "#fdeccb", "#fbe3dd", "#fce0c8", "#dfe9f7"];

/* The size of the pictures chosen in admin. */
export const CATEGORY_PICTURE = 64;

/* What people can shop for, across all stores or in one. */
export function CategoryTiles({categories, saleStoreId, wrap, icons}: {
  categories: HomeCategory[];
  /* Starts with "On sale", for a store that has a sale. */
  saleStoreId?: string;
  /* Show all of them in rows, instead of one row to swipe. */
  wrap?: boolean;
  /* Show the icons chosen in admin, instead of pictures of products. */
  icons?: boolean;
}) {
  const router = useRouter();
  const open = ({id, name, stores}: HomeCategory) => stores.length === 1
    ? router.push({
      pathname: "/store/[storeId]/category/[categoryId]",
      params: {storeId: stores[0].store.id, categoryId: id, name},
    })
    : router.push({pathname: "/category/[categoryId]", params: {categoryId: id, name}});
  const tiles = categories.map((category, index) => {
    const icon = icons && category.stores.find((shop) => shop.category.iconUrl)?.category.iconUrl;
    return (
      <Pressable
        key={category.id}
        accessibilityRole="button"
        onPress={() => open(category)}
        style={({pressed}) => [styles.item, wrap && styles.wrapItem, pressed && styles.pressed]}
      >
        {icon ? <Image source={icon} style={styles.icon} contentFit="contain" transition={120}/> : (
          <View style={[styles.tile, wrap && styles.wrapTile, {backgroundColor: TINTS[index % TINTS.length]}]}>
            <Image source={category.imageUrl || null} style={styles.image} contentFit="contain" transition={120}/>
          </View>
        )}
        <Text style={styles.name} numberOfLines={2}>{category.name}</Text>
      </Pressable>
    );
  });
  if (wrap) return <View style={styles.wrap}>{tiles}</View>;
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.list}>
      {saleStoreId ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({pathname: "/store/[storeId]/sale", params: {storeId: saleStoreId}})}
          style={({pressed}) => [styles.item, pressed && styles.pressed]}
        >
          <View style={[styles.icon, styles.sale]}><Icon name="tag" size={30} color="#ffffff"/></View>
          <Text style={styles.name}>On sale</Text>
        </Pressable>
      ) : null}
      {tiles}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  list: {gap: 14, paddingHorizontal: GUTTER},
  wrap: {flexDirection: "row", flexWrap: "wrap", rowGap: 18, paddingHorizontal: GUTTER - 6},
  wrapItem: {width: "33.33%", paddingHorizontal: 6},
  wrapTile: {width: "100%", height: 104, padding: 12},
  item: {width: 78, alignItems: "center", gap: 8},
  pressed: {opacity: 0.6},
  tile: {width: 78, height: 78, padding: 8, borderRadius: 24, overflow: "hidden"},
  icon: {width: CATEGORY_PICTURE, height: CATEGORY_PICTURE},
  sale: {alignItems: "center", justifyContent: "center", borderRadius: 32, backgroundColor: colors.bright},
  image: {flex: 1, mixBlendMode: "multiply"},
  name: {fontSize: 13, lineHeight: 16, fontWeight: "600", color: colors.text, textAlign: "center"},
});
