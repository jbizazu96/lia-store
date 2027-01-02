import {FlashList} from "@shopify/flash-list";
import type {Product} from "@shared/types/product";
import type {Store} from "@shared/types/store";
import {useRouter} from "expo-router";
import {useMemo, useState, type ReactElement} from "react";
import {StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent, type RefreshControlProps} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {CATEGORY_PICTURE, CategoryTiles} from "@/components/CategoryTiles";
import {ProductRail} from "@/components/ProductRail";
import {SectionTabs} from "@/components/SectionTabs";
import {StoreBanner, STORE_NAME_END} from "@/components/StoreBanner";
import {StoreFilter} from "@/components/StoreFilter";
import {StoreOrderType} from "@/components/StoreOrderType";
import {StoreSearchBar} from "@/components/StoreSearchBar";
import {STORE_BAR, StoreTopBar} from "@/components/StoreTopBar";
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

/*
 * A grocery store: its banner on top, then its categories, and search floating
 * below. Once the category icons have scrolled away, a line of tabs takes their
 * place, which shows only one category without leaving the page.
 */
export function GroceryStore({store, categories, onSale, empty, refreshControl}: GroceryStoreProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [solid, setSolid] = useState(false);
  const bottom = insets.bottom + 90;
  /* Where the category pictures end. The line of tabs then covers their names. */
  const [tilesEnd, setTilesEnd] = useState(Infinity);
  const [tabs, setTabs] = useState(false);

  const filters: {title: string; categoryId?: string; fresh?: boolean}[] = [
    {title: "All"},
    ...(onSale.length ? [{title: "On sale"}] : []),
    ...categories.map(({id, name, freshnessEligible}) => ({title: name, categoryId: id, fresh: freshnessEligible})),
  ];
  /* 0 is everything. */
  const [chosen, setChosen] = useState(0);
  const filter = chosen ? filters[chosen] : undefined;

  function follow({nativeEvent}: NativeSyntheticEvent<NativeScrollEvent>) {
    const {y} = nativeEvent.contentOffset;
    setSolid(y > STORE_NAME_END);
    setTabs(y + insets.top + STORE_BAR > tilesEnd);
  }

  const tiles = useMemo(() => homeCategories([{store, categories}]), [store, categories]);
  return (
    <View style={styles.screen}>
      <StoreTopBar storeId={store.id} storeName={store.name} solid={solid} below={tabs}>
        <SectionTabs
          titles={filters.map(({title}) => title)}
          active={chosen}
          onPress={setChosen}
          saleIndex={onSale.length ? 1 : undefined}
        />
      </StoreTopBar>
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
        contentContainerStyle={{paddingBottom: bottom}}
        ListHeaderComponent={(
          <>
            <StoreBanner store={store}/>
            <StoreOrderType store={store} small/>
            {tiles.length || onSale.length ? (
              <View
                onLayout={({nativeEvent: {layout}}) => setTilesEnd(layout.y + CATEGORY_PICTURE)}
                style={styles.tiles}
              >
                <CategoryTiles categories={tiles} saleStoreId={onSale.length ? store.id : undefined} icons/>
              </View>
            ) : null}
          </>
        )}
        ListEmptyComponent={empty}
        onScroll={follow}
        scrollEventThrottle={16}
        refreshControl={refreshControl}
      />
      {filter ? <StoreFilter storeId={store.id} categoryId={filter.categoryId} fresh={filter.fresh} bottom={bottom}/> : null}
      <StoreSearchBar storeId={store.id}/>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  tiles: {paddingBottom: 16},
  category: {paddingBottom: 20},
});
