import {FlashList} from "@shopify/flash-list";
import type {Product} from "@shared/types/product";
import {useCallback, useEffect, useRef, useState} from "react";
import {ActivityIndicator, StyleSheet, View} from "react-native";
import {DishCard} from "@/components/DishCard";
import {useCartBarSpace} from "@/components/FloatingBar";
import {PageState} from "@/components/PageState";
import {ProductCard} from "@/components/ProductCard";
import {getProductPage, type ProductCursor} from "@/services/catalog";
import {colors} from "@/theme";

interface ProductGridProps {
  storeId: string;
  categoryId?: string;
  searchTerm?: string;
  /* Only what is on sale today. */
  onSale?: boolean;
  emptyMessage: string;
  /* Space for what floats at the bottom, if it isn't CartBar. */
  bottom?: number;
}

/*
 * All products of a store that match, loading more while scrolling. Give it
 * a `key` that changes with the search, so each search starts fresh.
 */
export function ProductGrid({storeId, categoryId, searchTerm, onSale, emptyMessage, bottom}: ProductGridProps) {
  const cartBarSpace = useCartBarSpace();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [failed, setFailed] = useState(false);
  const cursor = useRef<ProductCursor | null>(null);
  const loading = useRef(false);
  const mounted = useRef(true);
  const [hasMore, setHasMore] = useState(true);

  const loadMore = useCallback(async () => {
    if (loading.current) return;
    loading.current = true;
    setFailed(false);
    try {
      const page = await getProductPage(storeId, {categoryId, searchTerm, onSale, cursor: cursor.current});
      if (!mounted.current) return;
      cursor.current = page.nextCursor;
      setHasMore(Boolean(page.nextCursor));
      setProducts((current) => [...(current ?? []), ...page.products]);
    } catch (error) {
      console.warn("Unable to load products", error);
      if (mounted.current) setFailed(true);
    } finally {
      loading.current = false;
    }
  }, [storeId, categoryId, searchTerm, onSale]);

  useEffect(() => {
    mounted.current = true;
    void loadMore();
    return () => { mounted.current = false; };
  }, [loadMore]);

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
      ListEmptyComponent={hasMore ? null : <PageState icon="search" message={emptyMessage}/>}
      ListFooterComponent={failed
        ? <PageState message="We couldn't load more products." onRetry={() => void loadMore()}/>
        : hasMore ? <ActivityIndicator color={colors.primary} style={styles.more}/> : null}
    />
  );
}

const styles = StyleSheet.create({cell: {flex: 1, paddingHorizontal: 6, paddingBottom: 20}, more: {padding: 20}});
