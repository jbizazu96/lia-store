import type {Product} from "@shared/types/product";
import {useRouter} from "expo-router";
import {useMemo} from "react";
import {StyleSheet, View} from "react-native";
import {ProductRail} from "@/components/ProductRail";
import {useLoad} from "@/hooks/useLoad";
import {getStorePreview} from "@/services/catalog";
import {suggestionRows} from "@/utils/suggestions";

/* Other products of the same store. An extra, so nothing shows while it loads or when it fails. */
export function ProductSuggestions({product}: {product: Product}) {
  const router = useRouter();
  const {storeId} = product;
  const {data} = useLoad(`suggestions ${storeId}`, () => getStorePreview(storeId));
  const rows = useMemo(() => data ? suggestionRows(product, data.categories, data.onSale) : [], [data, product]);
  if (!rows.length) return null;
  return (
    <View style={styles.rows}>
      {rows.map(({id, title, products, category}) => (
        <ProductRail
          key={id}
          title={title}
          products={products}
          action="See all"
          onPress={() => category
            ? router.push({
              pathname: "/store/[storeId]/category/[categoryId]",
              params: {storeId, categoryId: category.id, name: category.name},
            })
            : router.dismissTo({pathname: "/store/[storeId]", params: {storeId}})}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({rows: {gap: 22, paddingTop: 6}});
