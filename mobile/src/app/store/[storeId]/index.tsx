import {resolveStoreKind} from "@shared/config/storeKinds";
import {useLocalSearchParams} from "expo-router";
import {useState} from "react";
import {RefreshControl, StyleSheet, View} from "react-native";
import {GroceryStore} from "@/components/GroceryStore";
import {PageState} from "@/components/PageState";
import {RestaurantStore} from "@/components/RestaurantStore";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useLoad} from "@/hooks/useLoad";
import {forgetStorePreview, getStorePreview} from "@/services/catalog";
import {colors} from "@/theme";

export default function StoreScreen() {
  const {storeId} = useLocalSearchParams<{storeId: string}>();
  const {stores, failed, retry} = useMarketplace();
  const store = stores?.find(({id}) => id === storeId);
  const [refreshing, setRefreshing] = useState(false);
  const {data, failed: productsFailed, reload} = useLoad(`store ${storeId}`, () => getStorePreview(storeId));

  async function refresh() {
    setRefreshing(true);
    forgetStorePreview(storeId);
    await reload();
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
  const Page = resolveStoreKind(store.storeKind) === "restaurant" ? RestaurantStore : GroceryStore;
  return (
    <Page
      store={store}
      categories={data?.categories ?? []}
      onSale={data?.onSale ?? []}
      empty={empty}
      refreshControl={(
        <RefreshControl
          tintColor="#ffffff"
          colors={[colors.primary]}
          progressViewOffset={80}
          refreshing={refreshing}
          onRefresh={() => void refresh()}
        />
      )}
    />
  );
}

const styles = StyleSheet.create({screen: {flex: 1, backgroundColor: colors.surface}});
