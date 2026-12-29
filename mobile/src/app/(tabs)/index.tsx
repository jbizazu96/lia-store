import {DEFAULT_PROMOTION_LAYOUT, DEFAULT_TOP_CARD} from "@shared/types/homePromotion";
import {useRouter} from "expo-router";
import {Fragment, memo, useEffect, useMemo, useRef, useState} from "react";
import {Animated, type NativeScrollEvent, RefreshControl, ScrollView, StyleSheet, useWindowDimensions, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Banner, BANNER_HEIGHT} from "@/components/Banner";
import {CategoryTiles} from "@/components/CategoryTiles";
import {Heading} from "@/components/Heading";
import {HomeHeader} from "@/components/HomeHeader";
import {PageState} from "@/components/PageState";
import {ProductRail} from "@/components/ProductRail";
import {PromotionCards} from "@/components/PromotionCards";
import {SaleCard} from "@/components/SaleCard";
import {StoreCard} from "@/components/StoreCard";
import {StorePhotoCard} from "@/components/StorePhotoCard";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useTabBarScroll, useTabBarSpace} from "@/context/TabBarContext";
import {useBanner} from "@/hooks/useBanner";
import {useCatalogs} from "@/hooks/useCatalogs";
import {useHomeContent} from "@/hooks/useHomeContent";
import {forgetHomeContent} from "@/services/catalog";
import {colors, GUTTER} from "@/theme";
import {homeCategories, promotionRows, salesNear, salesPlace, storeHighlights} from "@/utils/home";
import {sortStores, splitStores} from "@/utils/stores";

const STORES_SHOWN = 8;
/* Without the admin's choices, every store may be on the top card. */
const NONE_HIDDEN: string[] = [];
/* The header turns white when the orange card ends behind its search box. */
const SEARCH_MIDDLE = 37;
/* The space the page leaves between its parts, which the header doesn't need. */
const TOP_GAP = 14;

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const {stores, failed, retry} = useMarketplace();
  const [headerHeight, setHeaderHeight] = useState(insets.top + 130);
  const [rowSpace, setRowSpace] = useState(60);
  const [onWhite, setOnWhite] = useState(false);
  const [rowGone, setRowGone] = useState(false);
  const [scroll] = useState(() => new Animated.Value(0));
  return (
    <View style={styles.screen}>
      {/* First, so screen readers start here. */}
      <HomeHeader
        onWhite={onWhite}
        scroll={scroll}
        rowSpace={rowSpace}
        rowGone={rowGone}
        onHeight={setHeaderHeight}
        onRowSpace={setRowSpace}
      />
      {stores?.length ? <HomeContent top={headerHeight} rowSpace={rowSpace} scroll={scroll} onWhite={setOnWhite} onRowGone={setRowGone}/> : (
        <>
          <View style={[styles.behindHeader, {height: headerHeight}]}/>
          {stores ? <PageState message="No stores are open to customers yet."/>
            : failed ? <PageState message="We couldn't load the stores." onRetry={retry}/>
              : <PageState/>}
        </>
      )}
    </View>
  );
}

interface HomeContentProps {
  /* The height of the header floating over the page. */
  top: number;
  /* The part of it that leaves with the page. */
  rowSpace: number;
  scroll: Animated.Value;
  /* Says whether the page behind the header is white. */
  onWhite: (white: boolean) => void;
  onRowGone: (gone: boolean) => void;
}

const HomeContent = memo(function HomeContent({top, rowSpace, scroll, onWhite, onRowGone}: HomeContentProps) {
  const router = useRouter();
  const {width} = useWindowDimensions();
  const {stores, deliveries} = useMarketplace();
  const {catalogs, refresh} = useCatalogs();
  const {content, failed: noContent, reload: reloadContent} = useHomeContent();
  const {slideSeconds, storesShown} = content?.topCard ?? DEFAULT_TOP_CARD;
  const slides = useBanner(catalogs, content || noContent ? content?.hiddenStoreIds ?? NONE_HIDDEN : undefined, storesShown);
  /* Every store is off, so the page starts white. */
  const noCard = slides?.length === 0;
  const scrolled = useRef(false);
  const onTabBarScroll = useTabBarScroll();
  const space = useTabBarSpace();
  const [refreshing, setRefreshing] = useState(false);

  const {near, far} = useMemo(() => splitStores(sortStores(stores ?? [], deliveries), deliveries), [stores, deliveries]);
  const categories = useMemo(() => catalogs && homeCategories(catalogs), [catalogs]);
  /* Stores that are too far away have their own place at the end. */
  const rails = useMemo(() => (catalogs ?? [])
    .filter(({store}) => near.some(({id}) => id === store.id))
    .map((catalog) => ({store: catalog.store, products: storeHighlights(catalog)}))
    .filter(({products}) => products.length > 0), [catalogs, near]);

  const sales = useMemo(() => salesNear((catalogs ?? []).filter(({store}) => near.some(({id}) => id === store.id))), [catalogs, near]);

  const {cardsPerRow, cardSeconds} = content?.promotionLayout ?? DEFAULT_PROMOTION_LAYOUT;
  const rows = useMemo(() => promotionRows(content?.promotions ?? [], cardsPerRow, rails.length), [content, cardsPerRow, rails.length]);

  const salesAfter = salesPlace(rails.length, rows);
  const salesRow = sales.length ? (
    <View>
      <Heading title="Sales near you"/>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stores}>
        {sales.map((sale) => (
          <SaleCard key={sale.store.id} sale={sale} delivery={deliveries.get(sale.store.id)} width={width * 0.76}/>
        ))}
      </ScrollView>
    </View>
  ) : null;

  async function refreshAll() {
    setRefreshing(true);
    forgetHomeContent();
    await Promise.all([refresh(), reloadContent()]);
    setRefreshing(false);
  }

  useEffect(() => {
    onWhite(noCard || scrolled.current);
    return () => onWhite(false);
  }, [noCard, onWhite]);

  /* Without a page to scroll, the whole header is there. */
  useEffect(() => () => {
    scroll.setValue(0);
    onRowGone(false);
  }, [scroll, onRowGone]);

  const onScroll = useMemo(() => Animated.event<NativeScrollEvent>([{nativeEvent: {contentOffset: {y: scroll}}}], {
    useNativeDriver: true,
    listener: (event) => {
      const {y} = event.nativeEvent.contentOffset;
      scrolled.current = y > BANNER_HEIGHT + SEARCH_MIDDLE + rowSpace;
      onWhite(noCard || scrolled.current);
      onRowGone(y > rowSpace * 0.6);
      onTabBarScroll(event);
    },
  }), [scroll, rowSpace, noCard, onWhite, onRowGone, onTabBarScroll]);

  return (
    <Animated.ScrollView
      contentContainerStyle={[styles.content, {paddingBottom: space}]}
      scrollIndicatorInsets={{top}}
      scrollEventThrottle={16}
      onScroll={onScroll}
      refreshControl={(
        <RefreshControl
          tintColor={noCard ? colors.primary : "#ffffff"}
          colors={[colors.primary]}
          progressViewOffset={top}
          refreshing={refreshing}
          onRefresh={() => void refreshAll()}
        />
      )}
    >
      {noCard ? <View style={{height: top - TOP_GAP}}/> : (
        <View style={[styles.card, {paddingTop: top}]}>
          {/* Orange above the page too, for when it is pulled down. */}
          <View style={styles.above}/>
          <Banner slides={slides} seconds={slideSeconds}/>
        </View>
      )}
      {!categories ? (
        <View style={styles.tilesWaiting}>
          {[0, 1, 2, 3].map((tile) => <View key={tile} style={styles.tileWaiting}/>)}
        </View>
      ) : categories.length ? <CategoryTiles categories={categories} icons/> : null}
      {near.length ? (
        <View>
          <Heading title="Stores near you" action="See all" onPress={() => router.push("/stores")}/>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stores}>
            {near.slice(0, STORES_SHOWN).map((store) => (
              <StoreCard key={store.id} store={store} delivery={deliveries.get(store.id)} width={width * 0.74}/>
            ))}
          </ScrollView>
        </View>
      ) : null}
      <PromotionCards promotions={rows.first} seconds={cardSeconds}/>
      {salesAfter < 0 ? salesRow : null}
      {rails.map(({store, products}, index) => (
        <Fragment key={store.id}>
          <ProductRail
            title={`From ${store.name}`}
            products={products}
            action="See all"
            onPress={() => router.push({pathname: "/store/[storeId]", params: {storeId: store.id}})}
          />
          <PromotionCards promotions={rows.between.get(index) ?? []} seconds={cardSeconds}/>
          {index === salesAfter ? salesRow : null}
        </Fragment>
      ))}
      {/* Not before the stores' products are there, or they would jump down. */}
      {catalogs && rows.last.map((row) => <PromotionCards key={row[0].id} promotions={row} seconds={cardSeconds}/>)}
      {far.length ? (
        <View>
          <Heading title="Farther away" action="See all" onPress={() => router.push("/stores")}/>
          <View style={styles.far}>
            {far.slice(0, STORES_SHOWN).map((store) => (
              <StorePhotoCard key={store.id} store={store} delivery={deliveries.get(store.id)}/>
            ))}
          </View>
        </View>
      ) : null}
    </Animated.ScrollView>
  );
});

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  behindHeader: {backgroundColor: colors.primary},
  /* The banner's round corners, with orange up to the top of the phone. */
  card: {borderBottomLeftRadius: 28, borderBottomRightRadius: 28, backgroundColor: colors.primary},
  content: {gap: 22},
  above: {position: "absolute", top: -600, left: 0, right: 0, height: 600, backgroundColor: colors.primary},
  tilesWaiting: {height: 102, flexDirection: "row", gap: 14, paddingHorizontal: GUTTER, overflow: "hidden"},
  tileWaiting: {width: 78, height: 78, borderRadius: 24, backgroundColor: colors.fill},
  far: {paddingHorizontal: GUTTER, paddingTop: 4},
  stores: {gap: 14, paddingHorizontal: GUTTER, paddingTop: 4},
});
