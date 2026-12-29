import {useRouter} from "expo-router";
import {useMemo, useState} from "react";
import {ScrollView, StyleSheet, View} from "react-native";
import {CartBar} from "@/components/CartBar";
import {CategoryTiles} from "@/components/CategoryTiles";
import {useCartBarSpace} from "@/components/FloatingBar";
import {Heading} from "@/components/Heading";
import {PageState} from "@/components/PageState";
import {ProductCard} from "@/components/ProductCard";
import {SearchField} from "@/components/SearchField";
import {StoreRow} from "@/components/StoreRow";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useCatalogs} from "@/hooks/useCatalogs";
import {useLoad} from "@/hooks/useLoad";
import {useSearchTerm} from "@/hooks/useSearchTerm";
import {searchMarketplace} from "@/services/catalog";
import {GUTTER} from "@/theme";
import {homeCategories} from "@/utils/home";

export default function SearchScreen() {
  const [text, setText] = useState("");
  const term = useSearchTerm(text);
  return (
    <View style={styles.screen}>
      <TopBar><SearchField placeholder="Search food, groceries, stores" value={text} onChange={setText}/></TopBar>
      {term ? <Results term={term}/> : <Browse/>}
      <CartBar/>
    </View>
  );
}

/* Before anything is typed. */
function Browse() {
  const space = useCartBarSpace();
  const {failed, retry} = useMarketplace();
  const {catalogs} = useCatalogs();
  const categories = useMemo(() => catalogs && homeCategories(catalogs), [catalogs]);
  if (!categories) {
    return failed ? <PageState message="We couldn't load the categories." onRetry={retry}/> : <PageState/>;
  }
  if (!categories.length) return <PageState icon="search" message="Type at least two letters."/>;
  return (
    <ScrollView
      contentContainerStyle={{paddingTop: 10, paddingBottom: space}}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      <Heading title="Shop by category"/>
      <View style={styles.tiles}><CategoryTiles categories={categories} wrap/></View>
    </ScrollView>
  );
}

function Results({term}: {term: string}) {
  const router = useRouter();
  const space = useCartBarSpace();
  const {deliveries} = useMarketplace();
  const {data, failed, reload} = useLoad(`search ${term}`, () => searchMarketplace(term));
  if (failed) return <PageState message="We couldn't search right now." onRetry={() => void reload()}/>;
  if (!data) return <PageState/>;
  if (data.stores.length + data.products.length === 0) {
    return <PageState icon="search" message={`Nothing found for "${term}". Try another word.`}/>;
  }
  return (
    <ScrollView
      contentContainerStyle={{paddingTop: 10, paddingBottom: space}}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {data.stores.length ? (
        <View style={styles.stores}>
          <Heading title="Stores"/>
          <View style={styles.inset}>
            {data.stores.map((store) => (
              <StoreRow
                key={store.id}
                store={store}
                delivery={deliveries.get(store.id)}
                onPress={() => router.push({pathname: "/store/[storeId]", params: {storeId: store.id}})}
              />
            ))}
          </View>
        </View>
      ) : null}
      {data.products.length ? <Heading title="Products"/> : null}
      <View style={[styles.inset, styles.products]}>
        {data.products.map(({product, storeName}) => (
          <View key={product.id} style={styles.product}><ProductCard product={product} note={storeName}/></View>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  tiles: {paddingTop: 6},
  stores: {paddingBottom: 14},
  inset: {paddingHorizontal: GUTTER},
  products: {flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 20, paddingTop: 4},
  product: {width: "48.3%"},
});
