import {useLocalSearchParams, useRouter} from "expo-router";
import {useRef, type ComponentRef} from "react";
import {ScrollView, StyleSheet, View} from "react-native";
import {CartBar} from "@/components/CartBar";
import {Chip} from "@/components/Chip";
import {FreshnessNote} from "@/components/FreshnessNote";
import {ProductGrid} from "@/components/ProductGrid";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useLoad} from "@/hooks/useLoad";
import {getStorePreview} from "@/services/catalog";
import {GUTTER} from "@/theme";

type ScrollViewRef = ComponentRef<typeof ScrollView>;

export default function CategoryScreen() {
  const router = useRouter();
  const {storeId, categoryId, name} =
    useLocalSearchParams<{storeId: string; categoryId: string; name?: string}>();
  const store = useMarketplace().stores?.find(({id}) => id === storeId);
  /* For the names to switch between and the freshness note; the page works without them. */
  const categories = useLoad(`store ${storeId}`, () => getStorePreview(storeId)).data?.categories ?? [];
  const chips = useRef<ScrollViewRef>(null);
  const chosen = categories.find(({id}) => id === categoryId);
  const title = chosen?.name || name || "Products";
  return (
    <View style={styles.screen}>
      <TopBar title={title} subtitle={store?.name}/>
      {categories.length > 1 ? (
        <View>
          <ScrollView
            ref={chips}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {categories.map((category) => (
              <View
                key={category.id}
                /* Opens with the chosen category in view. */
                onLayout={category.id === categoryId
                  ? ({nativeEvent: {layout}}) => chips.current?.scrollTo({x: layout.x - GUTTER, animated: false})
                  : undefined}
              >
                <Chip
                  title={category.name}
                  selected={category.id === categoryId}
                  onPress={() => router.setParams({categoryId: category.id, name: category.name})}
                />
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}
      <ProductGrid
        key={`${storeId}/${categoryId}`}
        storeId={storeId}
        categoryId={categoryId}
        header={chosen?.freshnessEligible ? <FreshnessNote/> : undefined}
        emptyMessage="Nothing here right now."
      />
      <CartBar/>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  chips: {gap: 8, paddingHorizontal: GUTTER, paddingVertical: 12},
});
