import {FlashList, type FlashListRef} from "@shopify/flash-list";
import type {Product} from "@shared/types/product";
import type {Store} from "@shared/types/store";
import {useRouter} from "expo-router";
import {useMemo, useRef, useState, type ReactElement} from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {CartBar} from "@/components/CartBar";
import {DishCard} from "@/components/DishCard";
import {useCartBarSpace} from "@/components/FloatingBar";
import {Heading} from "@/components/Heading";
import {Icon} from "@/components/Icon";
import {SECTION_TABS, SectionTabs} from "@/components/SectionTabs";
import {StoreBanner, TALL_STORE_NAME_END} from "@/components/StoreBanner";
import {StoreFilter} from "@/components/StoreFilter";
import {StoreOrderType} from "@/components/StoreOrderType";
import {STORE_BAR, StoreTopBar} from "@/components/StoreTopBar";
import {Text} from "@/components/Text";
import type {StoreCategory} from "@/services/catalog";
import {colors, GUTTER} from "@/theme";
import {menuSections, type MenuSection} from "@/utils/restaurant";

interface RestaurantStoreProps {
  store: Store;
  categories: StoreCategory[];
  onSale: Product[];
  /* Shown in place of dishes while there are none. */
  empty: ReactElement;
  refreshControl: ReactElement<RefreshControlProps>;
}

/* A restaurant: its banner, delivery or pickup, then its menu with tabs to move through it. */
export function RestaurantStore({store, categories, onSale, empty, refreshControl}: RestaurantStoreProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const space = useCartBarSpace();
  const [solid, setSolid] = useState(false);
  const [active, setActive] = useState(0);
  const list = useRef<FlashListRef<MenuSection>>(null);
  /* After a tap the tapped tab stays chosen until the page is moved by hand. */
  const tapped = useRef(false);
  const sections = useMemo(() => menuSections(categories), [categories]);
  const covered = insets.top + STORE_BAR + SECTION_TABS;

  /* The dishes on sale stay in their own part of the menu; the first tab shows only them. */
  const sale = onSale.length ? 1 : 0;
  const [onlySale, setOnlySale] = useState(false);

  function follow({nativeEvent: {contentOffset, contentSize, layoutMeasurement}}: NativeSyntheticEvent<NativeScrollEvent>) {
    setSolid(contentOffset.y > TALL_STORE_NAME_END);
    if (tapped.current || !list.current) return;
    if (contentOffset.y > 0 && contentOffset.y + layoutMeasurement.height >= contentSize.height - 2) {
      setActive(Math.max(0, sections.length - 1));
      return;
    }
    const top = contentOffset.y + covered + 24 - list.current.getFirstItemOffset();
    let current = 0;
    for (let index = 1; index < sections.length; index += 1) {
      const place = list.current.getLayout(index);
      if (!place || place.y > top) break;
      current = index;
    }
    setActive(current);
  }

  function jumpTo(index: number) {
    tapped.current = true;
    setActive(index);
    void list.current?.scrollToIndex({index, animated: true, viewOffset: -covered});
  }

  return (
    <View style={styles.screen}>
      <StoreTopBar storeId={store.id} storeName={store.name} solid={solid} search>
        {sections.length + sale > 1 ? (
          <SectionTabs
            titles={[...(sale ? ["On sale"] : []), ...sections.map(({title}) => title)]}
            active={onlySale ? 0 : active + sale}
            onPress={(index) => {
              const showSale = index < sale;
              setOnlySale(showSale);
              if (!showSale) jumpTo(index - sale);
            }}
            saleIndex={sale ? 0 : undefined}
          />
        ) : null}
      </StoreTopBar>
      <FlashList
        ref={list}
        data={sections}
        keyExtractor={({id}) => id}
        renderItem={({item, index}) => <Section section={item} storeId={store.id} first={index === 0}/>}
        contentContainerStyle={{paddingBottom: space}}
        ListHeaderComponent={(
          <>
            <StoreBanner store={store} tall/>
            <StoreOrderType store={store}/>
            {sale ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push({pathname: "/store/[storeId]/sale", params: {storeId: store.id}})}
                style={({pressed}) => [styles.sale, pressed && styles.pressed]}
              >
                <View style={styles.saleIcon}><Icon name="tag" size={20} color="#ffffff"/></View>
                <Text style={styles.saleText}>See what is on sale</Text>
                <Icon name="chevron-right" size={20} color={colors.primary}/>
              </Pressable>
            ) : null}
          </>
        )}
        ListEmptyComponent={empty}
        onScroll={follow}
        onScrollBeginDrag={() => { tapped.current = false; }}
        scrollEventThrottle={16}
        refreshControl={refreshControl}
      />
      {onlySale && sale ? <StoreFilter storeId={store.id}/> : null}
      <CartBar/>
    </View>
  );
}

function Section({section: {title, products, more, rail}, storeId, first}: {
  section: MenuSection;
  storeId: string;
  first: boolean;
}) {
  const router = useRouter();
  return (
    <View style={[styles.section, !first && styles.divider]}>
      <Heading
        title={title}
        action={more && `See all ${more.count}`}
        onPress={more && (() => router.push({
          pathname: "/store/[storeId]/category/[categoryId]",
          params: {storeId, categoryId: more.categoryId, name: title},
        }))}
      />
      {rail ? (
        <FlatList
          horizontal
          data={products}
          keyExtractor={({id}) => id}
          renderItem={({item}) => <DishCard product={item} width={160}/>}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.rail}
        />
      ) : (
        <View style={styles.grid}>
          {products.map((product) => (
            <View key={product.id} style={styles.dish}><DishCard product={product}/></View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {flex: 1, backgroundColor: colors.surface},
  sale: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 60,
    marginHorizontal: GUTTER,
    marginBottom: 14,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
  },
  saleIcon: {width: 38, height: 38, alignItems: "center", justifyContent: "center", borderRadius: 19, backgroundColor: colors.bright},
  saleText: {flex: 1, fontSize: 16, lineHeight: 21, fontWeight: "700", color: colors.primary},
  pressed: {opacity: 0.6},
  section: {paddingTop: 10, paddingBottom: 24},
  divider: {borderTopWidth: 6, borderTopColor: colors.fill},
  rail: {gap: 12, paddingHorizontal: GUTTER, paddingTop: 4},
  /* Half of the space between two dishes is on each side of a dish. */
  grid: {flexDirection: "row", flexWrap: "wrap", rowGap: 22, paddingHorizontal: GUTTER - 6, paddingTop: 4},
  dish: {width: "50%", paddingHorizontal: 6},
});
