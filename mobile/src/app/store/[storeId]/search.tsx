import {useLocalSearchParams} from "expo-router";
import {useState} from "react";
import {StyleSheet, View} from "react-native";
import {CartBar} from "@/components/CartBar";
import {ProductGrid} from "@/components/ProductGrid";
import {SearchField} from "@/components/SearchField";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useSearchTerm} from "@/hooks/useSearchTerm";

/* Shows every product until something is typed. */
export default function StoreSearchScreen() {
  const {storeId} = useLocalSearchParams<{storeId: string}>();
  const store = useMarketplace().stores?.find(({id}) => id === storeId);
  const [text, setText] = useState("");
  const term = useSearchTerm(text);
  return (
    <View style={styles.screen}>
      <TopBar>
        <SearchField placeholder={`Search ${store?.name ?? "this store"}`} value={text} onChange={setText}/>
      </TopBar>
      <ProductGrid
        key={term}
        storeId={storeId}
        searchTerm={term}
        emptyMessage={term ? `Nothing found for "${term}".` : "This store has no products yet."}
      />
      <CartBar/>
    </View>
  );
}

const styles = StyleSheet.create({screen: {flex: 1}});
