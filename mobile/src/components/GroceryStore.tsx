import {FlashList} from "@shopify/flash-list";
import type {Product} from "@shared/types/product";
import type {Store} from "@shared/types/store";
import {useRouter} from "expo-router";
import {useMemo, useState, type ReactElement} from "react";
import {StyleSheet, View, type RefreshControlProps} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {CategoryTiles} from "@/components/CategoryTiles";
import {ProductRail} from "@/components/ProductRail";
import {StoreBanner, STORE_NAME_END} from "@/components/StoreBanner";
import {StoreSearchBar} from "@/components/StoreSearchBar";
import {StoreTopBar} from "@/components/StoreTopBar";
import type {StoreCategory} from "@/services/catalog";
import {colors} from "@/theme";
import {homeCategories} from "@/utils/home";

interface GroceryStoreProps {
  store: Store;
  categories: StoreCategory[];
  onSale: Product[];
  /* Shown in place of products while there are none. */
  empty: ReactElement;
  refreshControl: ReactElement<RefreshControlProps>;
}

/* A grocery store: its banner on top, then its categories, and search floating below. */
export function GroceryStore({store, categories, onSale, empty, refreshControl}: GroceryStoreProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [solid, setSolid] = useState(false);
  const tiles = useMemo(() => homeCategories([{store, categories}]), [store, categories]);
  return (
    <View style={styles.screen}>
      <StoreTopBar storeId={store.id} storeName={store.name} solid={solid}/>
      <FlashList
        data={categories}
        keyExtractor={({id}) => id}
        renderItem={({item}) => (
          <View style={styles.category}>
            <ProductRail
              title={item.name}
              products={item.products}
              action={`See all ${item.productCount}`}
              onPress={() => router.push({
                pathname: "/store/[storeId]/category/[categoryId]",
                params: {storeId: store.id, categoryId: item.id, name: item.name},
              })}
            />
          </View>
        )}
        contentContainerStyle={{paddingBottom: insets.bottom + 90}}
        ListHeaderComponent={(
          <>
            <StoreBanner store={store}/>
            {tiles.length || onSale.length ? (
              <View style={styles.tiles}>
                <CategoryTiles categories={tiles} saleStoreId={onSale.length ? store.id : undefined} icons/>
              </View>
            ) : null}
          </>
        )}
        ListEmptyComponent={empty}
        onScroll={({nativeEvent}) => setSolid(nativeEvent.contentOffset.y > STORE_NAME_END)}
        scrollEventThrottle={16}
        refreshControl={refreshControl}
      />
      <StoreSearchBar storeId={store.id}/>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  tiles: {paddingBottom: 16},
  category: {paddingBottom: 20},
});
