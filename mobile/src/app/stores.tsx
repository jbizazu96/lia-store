import {FlashList} from "@shopify/flash-list";
import {resolveStoreKind} from "@shared/config/storeKinds";
import {formatMoney} from "@shared/utils/formatMoney";
import {useLocalSearchParams} from "expo-router";
import {useMemo, useState} from "react";
import {StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {CartButton} from "@/components/CartButton";
import {Icon} from "@/components/Icon";
import {PageState} from "@/components/PageState";
import {StoreKinds, type StoreKindChoice} from "@/components/StoreKinds";
import {StorePhotoCard} from "@/components/StorePhotoCard";
import {Text} from "@/components/Text";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {colors, GUTTER} from "@/theme";
import {sortStores} from "@/utils/stores";

/* Every store, or only those of a promotion, nearest first. */
export default function StoresScreen() {
  const insets = useSafeAreaInsets();
  const {stores, failed, retry, deliveries} = useMarketplace();
  /* From a free delivery promotion: what it takes to get it. */
  const params = useLocalSearchParams<{freeFrom?: string; only?: string; title?: string}>();
  const freeFrom = Number(params.freeFrom) || 0;
  const {only} = params;
  const [kind, setKind] = useState<StoreKindChoice>("all");
  const shown = useMemo(() => sortStores(
    (stores ?? []).filter(({id, storeKind}) => only ? only.split(",").includes(id) : kind === "all" || resolveStoreKind(storeKind) === kind),
    deliveries,
  ), [stores, kind, deliveries, only]);
  return (
    <View style={styles.screen}>
      <TopBar title={only && params.title || "Stores near you"} right={<CartButton/>}/>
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
              <View style={styles.kinds}>
                {freeFrom ? (
                  <View accessible style={styles.offer}>
                    <Icon name="bike" size={22} color={colors.green}/>
                    <Text style={styles.offerText}>
                      Free delivery when your items come to {formatMoney(freeFrom / 100)} or more. Your cart shows how much is left.
                    </Text>
                  </View>
                ) : null}
                {only ? null : <StoreKinds value={kind} onChange={setKind}/>}
              </View>
            )}
            ListEmptyComponent={<PageState message={only ? "These stores are not open on LIA now." : "No stores here yet."}/>}
          />
        )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  kinds: {gap: 14, paddingBottom: 18},
  offer: {flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 18, backgroundColor: colors.greenSoft},
  offerText: {flex: 1, fontSize: 15, lineHeight: 20, fontWeight: "700", color: colors.green},
});
