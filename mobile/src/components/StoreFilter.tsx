import {StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {ProductGrid} from "@/components/ProductGrid";
import {SECTION_TABS} from "@/components/SectionTabs";
import {STORE_BAR} from "@/components/StoreTopBar";
import {colors} from "@/theme";

/*
 * Only one category of a store, or what it has on sale, over the store's own
 * page and under its line of tabs. The page keeps its place behind it.
 */
export function StoreFilter({storeId, categoryId, bottom}: {
  storeId: string;
  /* Without one, what is on sale. */
  categoryId?: string;
  /* Space for what floats at the bottom, if it isn't CartBar. */
  bottom?: number;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.page, {paddingTop: insets.top + STORE_BAR + SECTION_TABS}]}>
      <ProductGrid
        key={categoryId ?? "sale"}
        storeId={storeId}
        categoryId={categoryId}
        onSale={!categoryId}
        bottom={bottom}
        emptyMessage={categoryId ? "No products here yet." : "Nothing is on sale here right now."}
      />
    </View>
  );
}

const styles = StyleSheet.create({page: {...StyleSheet.absoluteFill, backgroundColor: colors.surface}});
