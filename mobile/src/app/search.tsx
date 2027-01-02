import {FlashList} from "@shopify/flash-list";
import type {Store} from "@shared/types/store";
import {useFocusEffect, useRouter} from "expo-router";
import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {ActivityIndicator, ScrollView, StyleSheet, View} from "react-native";
import {Button} from "@/components/Button";
import {CartBar} from "@/components/CartBar";
import {CategoryTiles} from "@/components/CategoryTiles";
import {useCartBarSpace} from "@/components/FloatingBar";
import {Heading} from "@/components/Heading";
import {PageState} from "@/components/PageState";
import {ProductCard} from "@/components/ProductCard";
import {RecentSearches} from "@/components/RecentSearches";
import {SearchField} from "@/components/SearchField";
import {StoreRow} from "@/components/StoreRow";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useCatalogs} from "@/hooks/useCatalogs";
import {usePages} from "@/hooks/usePages";
import {useSearchTerm} from "@/hooks/useSearchTerm";
import {findProducts, findStores, type FoundProduct} from "@/services/catalog";
import {readRecentSearches, saveRecentSearches} from "@/services/recentSearches";
import {colors, GUTTER} from "@/theme";
import {homeCategories} from "@/utils/home";
import {withSearch} from "@/utils/recentSearches";

export default function SearchScreen() {
  const [text, setText] = useState("");
  const term = useSearchTerm(text);
  const [recent, setRecent] = useState(readRecentSearches);
  /* What was typed, once it found something. */
  const useful = useRef("");

  const keep = useCallback((change: (searches: string[]) => string[]) => {
    const searches = change(readRecentSearches());
    saveRecentSearches(searches);
    setRecent(searches);
  }, []);

  /* Few people press Search on the keyboard, so leaving the page with results counts too. */
  useFocusEffect(useCallback(() => () => {
    if (useful.current) keep((searches) => withSearch(searches, useful.current));
  }, [keep]));

  return (
    <View style={styles.screen}>
      <TopBar>
        <SearchField
          placeholder="Search food, groceries, stores"
          value={text}
          onChange={(next) => {
            useful.current = "";
            setText(next);
          }}
          onSubmit={() => keep((searches) => withSearch(searches, text))}
        />
      </TopBar>
      {term ? <Results key={term} term={term} onFound={() => { useful.current = text; }}/> : (
        <Browse
          recent={recent}
          onSearch={setText}
          onForget={(search) => keep((searches) => search ? searches.filter((other) => other !== search) : [])}
        />
      )}
      <CartBar/>
    </View>
  );
}

/* Before anything is typed. */
function Browse({recent, onSearch, onForget}: {
  recent: string[];
  onSearch: (search: string) => void;
  /* One of them, or all without one. */
  onForget: (search?: string) => void;
}) {
  const space = useCartBarSpace();
  const {failed, retry} = useMarketplace();
  const {catalogs} = useCatalogs();
  const categories = useMemo(() => catalogs && homeCategories(catalogs), [catalogs]);
  return (
    <ScrollView
      contentContainerStyle={[styles.browse, {paddingBottom: space}]}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {recent.length ? <RecentSearches searches={recent} onSearch={onSearch} onForget={onForget}/> : null}
      {categories?.length ? (
        <View>
          <Heading title="Shop by category"/>
          <View style={styles.tiles}><CategoryTiles categories={categories} wrap/></View>
        </View>
      ) : !categories ? (
        failed ? <PageState message="We couldn't load the categories." onRetry={retry}/> : <PageState/>
      ) : recent.length ? null : <PageState icon="search" message="Type at least two letters."/>}
    </ScrollView>
  );
}

function Results({term, onFound}: {term: string; onFound: () => void}) {
  const space = useCartBarSpace();
  const stores = usePages<Store, string>((cursor) => findStores(term, cursor));
  const products = usePages<FoundProduct, string>((cursor) => findProducts(term, cursor));
  const found = Boolean(stores.items?.length || products.items?.length);
  const latest = useRef(onFound);
  useEffect(() => { latest.current = onFound; });
  useEffect(() => { if (found) latest.current(); }, [found]);

  if (!stores.items || !products.items) {
    const retry = () => [stores, products].filter(({failed}) => failed).forEach(({loadMore}) => void loadMore());
    return stores.failed || products.failed
      ? <PageState message="We couldn't search right now." onRetry={retry}/>
      : <PageState/>;
  }
  if (!found) return <PageState icon="search" message={`Nothing found for "${term}". Try another word.`}/>;
  return (
    <FlashList
      data={products.items}
      numColumns={2}
      keyExtractor={({product}) => product.id}
      renderItem={({item: {product, storeName}}) => (
        <View style={styles.product}><ProductCard product={product} note={storeName}/></View>
      )}
      contentContainerStyle={{paddingHorizontal: GUTTER - 6, paddingTop: 10, paddingBottom: space}}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      onEndReached={() => { if (products.hasMore && !products.failed) void products.loadMore(); }}
      onEndReachedThreshold={0.6}
      ListHeaderComponent={(
        <View style={styles.header}>
          {stores.items.length ? <Stores {...stores} stores={stores.items}/> : null}
          {products.items.length ? <Heading title="Products"/> : null}
        </View>
      )}
      ListFooterComponent={products.failed
        ? <PageState message="We couldn't load more products." onRetry={() => void products.loadMore()}/>
        : products.hasMore ? <ActivityIndicator color={colors.primary} style={styles.more}/> : null}
    />
  );
}

/* The products below load by scrolling, so more stores need a button. */
function Stores({stores, hasMore, failed, loadMore}: {
  stores: Store[];
  hasMore: boolean;
  failed: boolean;
  loadMore: () => Promise<void>;
}) {
  const router = useRouter();
  const {deliveries} = useMarketplace();
  const [loading, setLoading] = useState(false);
  return (
    <View style={styles.stores}>
      <Heading title="Stores"/>
      <View style={styles.inset}>
        {stores.map((store) => (
          <StoreRow
            key={store.id}
            store={store}
            delivery={deliveries.get(store.id)}
            onPress={() => router.push({pathname: "/store/[storeId]", params: {storeId: store.id}})}
          />
        ))}
        {hasMore ? (
          <Button
            title={failed ? "Try again" : "Show more stores"}
            secondary
            loading={loading}
            onPress={() => {
              setLoading(true);
              void loadMore().finally(() => setLoading(false));
            }}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1},
  browse: {gap: 18, paddingTop: 10},
  tiles: {paddingTop: 6},
  /* The headings bring their own margin. */
  header: {marginHorizontal: 6 - GUTTER, paddingBottom: 4},
  stores: {paddingBottom: 14},
  inset: {paddingHorizontal: GUTTER},
  product: {flex: 1, paddingHorizontal: 6, paddingBottom: 20},
  more: {padding: 20},
});
