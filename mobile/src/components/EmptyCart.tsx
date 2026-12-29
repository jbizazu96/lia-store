import {getProductImageUrl} from "@shared/product/productImageSelector";
import {useRouter} from "expo-router";
import {useMemo, useState} from "react";
import {ScrollView, StyleSheet} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {Button} from "@/components/Button";
import {HungryBag} from "@/components/HungryBag";
import {Message} from "@/components/Message";
import {Text} from "@/components/Text";
import {useCatalogs} from "@/hooks/useCatalogs";
import {colors, GUTTER} from "@/theme";
import {storePicks} from "@/utils/home";

/* `changes` says why the cart is empty when the server had to remove something. */
export function EmptyCart({changes}: {changes: string}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {catalogs} = useCatalogs();
  /* Other products each time the empty cart opens, one from each store in turn. */
  const [seed] = useState(() => String(Math.random()));
  const pictures = useMemo(() => {
    const stores = storePicks(catalogs ?? [], seed);
    return [0, 1, 2]
      .flatMap((round) => stores.flatMap(({products}) => products[round] ?? []))
      .slice(0, 3)
      .map((product) => getProductImageUrl(product, "card"));
  }, [catalogs, seed]);

  return (
    <ScrollView contentContainerStyle={[styles.content, {paddingBottom: insets.bottom + 48}]}>
      <Message text={changes}/>
      <HungryBag pictures={pictures}/>
      <Text accessibilityRole="header" style={styles.title}>Your cart is empty</Text>
      <Text style={styles.text}>Fill it with something good from a store near you.</Text>
      <Button title="Browse stores" onPress={() => router.dismissTo("/")}/>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {flexGrow: 1, justifyContent: "center", paddingHorizontal: GUTTER},
  title: {marginTop: 16, fontSize: 26, lineHeight: 32, fontWeight: "800", letterSpacing: -0.5, color: colors.text, textAlign: "center"},
  text: {marginTop: 4, marginBottom: 24, fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: "center"},
});
