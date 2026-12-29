import {useLocalSearchParams, useRouter} from "expo-router";
import {ScrollView, StyleSheet, View} from "react-native";
import {CartBar} from "@/components/CartBar";
import {useCartBarSpace} from "@/components/FloatingBar";
import {PageState} from "@/components/PageState";
import {ProductRail} from "@/components/ProductRail";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useCatalogs} from "@/hooks/useCatalogs";
import {homeCategories} from "@/utils/home";

/* One category in every nearby store that has it. */
export default function MarketCategoryScreen() {
  const router = useRouter();
  const {categoryId, name} = useLocalSearchParams<{categoryId: string; name?: string}>();
  const {failed, retry} = useMarketplace();
  const space = useCartBarSpace();
  const {catalogs} = useCatalogs();
  const category = catalogs && homeCategories(catalogs).find(({id}) => id === categoryId);
  return (
    <View style={styles.screen}>
      <TopBar title={category?.name || name || "Products"}/>
      {!catalogs ? (failed
        ? <PageState message="We couldn't load the products." onRetry={retry}/>
        : <PageState/>)
        : !category ? <PageState message="Nothing here right now."/>
          : (
            <ScrollView contentContainerStyle={[styles.content, {paddingBottom: space}]}>
              {category.stores.map(({store, category: {productCount, products}}) => (
                <ProductRail
                  key={store.id}
                  title={store.name}
                  products={products}
                  action={`See all ${productCount}`}
                  onPress={() => router.push({
                    pathname: "/store/[storeId]/category/[categoryId]",
                    params: {storeId: store.id, categoryId, name: category.name},
                  })}
                />
              ))}
            </ScrollView>
          )}
      <CartBar/>
    </View>
  );
}

const styles = StyleSheet.create({screen: {flex: 1}, content: {gap: 22, paddingTop: 8}});
