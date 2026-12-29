import {useLocalSearchParams, useRouter} from "expo-router";
import {StyleSheet, View} from "react-native";
import {CartBar} from "@/components/CartBar";
import {ProductGrid} from "@/components/ProductGrid";
import {TextLink} from "@/components/TextLink";
import {TopBar} from "@/components/TopBar";
import {useMarketplace} from "@/context/MarketplaceContext";

/* Everything one store has on sale today. */
export default function SaleScreen() {
  const router = useRouter();
  const {storeId} = useLocalSearchParams<{storeId: string}>();
  const store = useMarketplace().stores?.find(({id}) => id === storeId);
  return (
    <View style={styles.screen}>
      <TopBar
        title="On sale"
        subtitle={store?.name}
        right={<TextLink title="Visit store" onPress={() => router.push({pathname: "/store/[storeId]", params: {storeId}})}/>}
      />
      <ProductGrid key={storeId} storeId={storeId} onSale emptyMessage="Nothing is on sale here right now."/>
      <CartBar/>
    </View>
  );
}

const styles = StyleSheet.create({screen: {flex: 1}});
