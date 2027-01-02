import {FlashList} from "@shopify/flash-list";
import type {Product} from "@shared/types/product";
import type {ReactElement} from "react";
import {ActivityIndicator, StyleSheet, View} from "react-native";
import {DishCard} from "@/components/DishCard";
import {useCartBarSpace} from "@/components/FloatingBar";
import {PageState} from "@/components/PageState";
import {ProductCard} from "@/components/ProductCard";
import {usePages} from "@/hooks/usePages";
import {getProductPage, type ProductCursor} from "@/services/catalog";
import {colors} from "@/theme";

interface ProductGridProps {
  storeId: string;
  categoryId?: string;
  searchTerm?: string;
  /* Only what is on sale today. */
  onSale?: boolean;
  emptyMessage: string;
  /* Above the products, when there are any. */
  header?: ReactElement;
  /* Space for what floats at the bottom, if it isn't CartBar. */
  bottom?: number;
}

/*
 * All products of a store that match, loading more while scrolling. Give it
 * a `key` that changes with the search, so each search starts fresh.
 */
export function ProductGrid({storeId, categoryId, searchTerm, onSale, emptyMessage, header, bottom}: ProductGridProps) {
  const cartBarSpace = useCartBarSpace();
  const {items: products, failed, hasMore, loadMore} = usePages<Product, ProductCursor>(
    (cursor) => getProductPage(storeId, {categoryId, searchTerm, onSale, cursor}),
  );
  if (!products) {
    return failed
      ? <PageState message="We couldn't load the products." onRetry={() => void loadMore()}/>
      : <PageState/>;
  }
  return (
    <FlashList
      data={products}
      numColumns={2}
      keyExtractor={(product) => product.id}
      renderItem={({item}) => (
        <View style={styles.cell}>
          {item.storeKind === "restaurant" ? <DishCard product={item}/> : <ProductCard product={item}/>}
        </View>
      )}
      contentContainerStyle={{paddingHorizontal: 12, paddingTop: 10, paddingBottom: bottom ?? cartBarSpace}}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      onEndReached={() => { if (hasMore && !failed) void loadMore(); }}
      onEndReachedThreshold={0.6}
      ListHeaderComponent={header && products.length ? <View style={styles.header}>{header}</View> : null}
      ListEmptyComponent={hasMore ? null : <PageState icon="search" message={emptyMessage}/>}
      ListFooterComponent={failed
        ? <PageState message="We couldn't load more products." onRetry={() => void loadMore()}/>
        : hasMore ? <ActivityIndicator color={colors.primary} style={styles.more}/> : null}
    />
  );
}

const styles = StyleSheet.create({
  header: {paddingHorizontal: 6, paddingBottom: 14},
  cell: {flex: 1, paddingHorizontal: 6, paddingBottom: 20},
  more: {padding: 20},
});
