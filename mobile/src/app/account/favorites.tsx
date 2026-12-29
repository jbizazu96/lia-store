import {FlashList} from "@shopify/flash-list";
import {StyleSheet, View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {PageState} from "@/components/PageState";
import {SignInPrompt} from "@/components/SignInPrompt";
import {StorePhotoCard} from "@/components/StorePhotoCard";
import {TopBar} from "@/components/TopBar";
import {useAuth} from "@/context/AuthContext";
import {useFavorites} from "@/context/FavoritesContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {GUTTER} from "@/theme";

export default function FavoritesScreen() {
  const insets = useSafeAreaInsets();
  const {status} = useAuth();
  const {stores, failed, retry, deliveries} = useMarketplace();
  const {storeIds} = useFavorites();
  return (
    <View style={styles.screen}>
      <TopBar title="Saved stores"/>
      {status !== "ready" ? <SignInPrompt message="Sign in to see your saved stores."/>
        : !stores ? (failed
          ? <PageState message="We couldn't load your stores." onRetry={retry}/>
          : <PageState/>)
        : (
          <FlashList
            data={stores.filter(({id}) => storeIds.includes(id))}
            extraData={deliveries}
            keyExtractor={(store) => store.id}
            renderItem={({item}) => <StorePhotoCard store={item} delivery={deliveries.get(item.id)}/>}
            contentContainerStyle={{paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: insets.bottom + 24}}
            ListEmptyComponent={<PageState icon="heart" message="No saved stores yet. Tap the heart on a store to save it."/>}
          />
        )}
    </View>
  );
}

const styles = StyleSheet.create({screen: {flex: 1}});
