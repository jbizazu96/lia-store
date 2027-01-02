import {resolveStoreKind} from "@shared/config/storeKinds";
import {useLocalSearchParams} from "expo-router";
import {useMemo, useState} from "react";
import {RefreshControl, StyleSheet, View} from "react-native";
import {FarStoreSheet} from "@/components/FarStoreSheet";
import {GroceryStore} from "@/components/GroceryStore";
import {PageState} from "@/components/PageState";
import {RestaurantStore} from "@/components/RestaurantStore";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useLoad} from "@/hooks/useLoad";
import {forgetMenu, forgetStorePreview, getMenu, getStorePreview} from "@/services/catalog";
import {colors} from "@/theme";

export default function StoreScreen() {
  const {storeId} = useLocalSearchParams<{storeId: string}>();
  const {stores, failed, retry} = useMarketplace();
  const store = stores?.find(({id}) => id === storeId);
  const [refreshing, setRefreshing] = useState(false);
  const {data, failed: productsFailed, reload} = useLoad(`store ${storeId}`, () => getStorePreview(storeId));

  const restaurant = resolveStoreKind(store?.storeKind) === "restaurant";
  const menu = useLoad(`menu ${restaurant ? storeId : ""}`, () => restaurant ? getMenu(storeId) : Promise.resolve([]));
  /* Until the whole menu is here, or if it doesn't come, the first dishes of each category. */
  const dishes = useMemo(() => menu.data ?? [...new Map((data?.categories ?? [])
    .flatMap(({products}) => products).map((dish) => [dish.id, dish])).values()], [menu.data, data]);

  async function refresh() {
    setRefreshing(true);
    forgetStorePreview(storeId);
    forgetMenu(storeId);
    await Promise.all([reload(), menu.reload()]);
    setRefreshing(false);
  }

  if (!store) {
    return (
      <View style={styles.screen}>
        <TopBar title="Store"/>
        {stores ? <PageState icon="store" message="This store isn't available right now."/>
          : failed ? <PageState message="We couldn't load this store." onRetry={retry}/>
            : <PageState/>}
      </View>
    );
  }

  const empty = productsFailed
    ? <PageState message="We couldn't load the products." onRetry={() => void reload()}/>
    : <PageState message={data && "This store has no products yet."}/>;
  const refreshControl = (
    <RefreshControl
      tintColor="#ffffff"
      colors={[colors.primary]}
      progressViewOffset={80}
      refreshing={refreshing}
      onRefresh={() => void refresh()}
    />
  );
  const shared = {store, onSale: data?.onSale ?? [], empty, refreshControl};
  return (
    <>
      {restaurant
        ? <RestaurantStore {...shared} dishes={dishes}/>
        : <GroceryStore {...shared} categories={data?.categories ?? []}/>}
      <FarStoreSheet key={storeId} store={store}/>
    </>
  );
}

const styles = StyleSheet.create({screen: {flex: 1, backgroundColor: colors.surface}});
