import {FlashList} from "@shopify/flash-list";
import {resolveStoreKind} from "@shared/config/storeKinds";
import {useMemo, useState} from "react";
import {StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {CartButton} from "@/components/CartButton";
import {PageState} from "@/components/PageState";
import {StoreKinds, type StoreKindChoice} from "@/components/StoreKinds";
import {StorePhotoCard} from "@/components/StorePhotoCard";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {GUTTER} from "@/theme";
import {sortStores} from "@/utils/stores";

/* Every store, nearest first. */
export default function StoresScreen() {
  const insets = useSafeAreaInsets();
  const {stores, failed, retry, deliveries} = useMarketplace();
  const [kind, setKind] = useState<StoreKindChoice>("all");
  const shown = useMemo(() => sortStores(
    (stores ?? []).filter(({storeKind}) => kind === "all" || resolveStoreKind(storeKind) === kind),
    deliveries,
  ), [stores, kind, deliveries]);
  return (
    <View style={styles.screen}>
      <TopBar title="Stores near you" right={<CartButton/>}/>
      {!stores ? (failed
        ? <PageState message="We couldn't load the stores." onRetry={retry}/>
        : <PageState/>)
        : (
          <FlashList
            data={shown}
            extraData={deliveries}
            keyExtractor={(store) => store.id}
            renderItem={({item}) => <StorePhotoCard store={item} delivery={deliveries.get(item.id)}/>}
            contentContainerStyle={{paddingHorizontal: GUTTER, paddingTop: 4, paddingBottom: insets.bottom + 24}}
            ListHeaderComponent={(
              <View style={styles.kinds}><StoreKinds value={kind} onChange={setKind}/></View>
            )}
            ListEmptyComponent={<PageState message="No stores here yet."/>}
          />
        )}
    </View>
  );
}

const styles = StyleSheet.create({screen: {flex: 1}, kinds: {paddingBottom: 18}});
