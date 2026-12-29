import {resolveStoreKind} from "@shared/config/storeKinds";
import {cartLineKey} from "@shared/types/cart";
import type {Product} from "@shared/types/product";
import {useRouter} from "expo-router";
import {useEffect, useState} from "react";
import {Pressable, StyleSheet, View} from "react-native";
import {Icon} from "@/components/Icon";
import {Text} from "@/components/Text";
import {useCart} from "@/context/CartContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useAddToCart} from "@/hooks/useAddToCart";
import {getProduct} from "@/services/catalog";
import {colors} from "@/theme";
import {cartLine, isPurchasable, itemCount, maxQuantity} from "@/utils/cart";

/* The stepper folds back into the count after this long without a tap. */
const OPEN_MS = 3000;

/*
 * Adds one without opening the product, then opens into a small stepper and
 * folds into a dark "2 ×". A dish with choices, such as its protein, opens
 * instead, because they are made on its page.
 */
export function AddButton({product}: {product: Product}) {
  const router = useRouter();
  const {stores} = useMarketplace();
  const {items, setQuantity} = useCart();
  const add = useAddToCart();
  /* Counts taps, so each one starts the wait again. 0 is folded. */
  const [taps, setTaps] = useState(0);
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    if (!taps) return;
    const timer = setTimeout(() => setTaps(0), OPEN_MS);
    return () => clearTimeout(timer);
  }, [taps]);

  const store = stores?.find(({id}) => id === product.storeId);
  if (!store || !isPurchasable(product)) return null;
  const lines = items.filter(({id}) => id === product.id);
  const count = itemCount(lines);
  const full = count >= maxQuantity(product);

  async function addOne() {
    if (!store || checking) return;
    let dish = product;
    /* Lists of dishes don't say which have choices. */
    if (resolveStoreKind(store.storeKind) === "restaurant") {
      setChecking(true);
      const latest = await getProduct(product.id).catch(() => null);
      setChecking(false);
      if (!latest || latest.optionGroups?.length || !isPurchasable(latest)) {
        router.push({pathname: "/product/[productId]", params: {productId: product.id}});
        return;
      }
      dish = latest;
    }
    add(store, cartLine(dish, store, [], ""), 1, () => setTaps((current) => current + 1));
  }

  function change() {
    /* Which one to remove is only clear in the cart. */
    if (lines.some(({choices}) => choices?.length)) router.push("/cart");
    else setTaps(1);
  }

  function removeOne() {
    /* The one without a note first. */
    const line = lines.find((item) => cartLineKey(item) === product.id) ?? lines[0];
    setQuantity(cartLineKey(line), line.quantity - 1);
    setTaps((current) => count > 1 ? current + 1 : 0);
  }

  if (!count) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Add ${product.name}`}
        accessibilityState={{busy: checking}}
        onPress={() => void addOne()}
        style={({pressed}) => [styles.place, styles.pill, styles.round, (pressed || checking) && styles.pressed]}
      >
        <Icon name="plus" size={20} weight={2.5}/>
      </Pressable>
    );
  }
  if (!taps) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${count} ${product.name} in your cart`}
        accessibilityHint="Changes how many"
        onPress={change}
        style={({pressed}) => [styles.place, styles.pill, styles.round, styles.count, pressed && styles.pressed]}
      >
        <Text style={styles.countText}>{count}<Text style={styles.times}> ×</Text></Text>
      </Pressable>
    );
  }
  return (
    <View style={[styles.place, styles.pill, styles.stepper]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${count === 1 ? "Remove" : "One less"} ${product.name}`}
        onPress={removeOne}
        style={({pressed}) => [styles.step, pressed && styles.pressed]}
      >
        <Icon name={count === 1 ? "trash" : "minus"} size={20}/>
      </Pressable>
      <Text accessibilityLabel={`Quantity ${count}`} style={styles.quantity}>{count}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`One more ${product.name}`}
        accessibilityState={{disabled: full}}
        disabled={full}
        onPress={() => void addOne()}
        style={({pressed}) => [styles.step, pressed && styles.pressed, full && styles.full]}
      >
        <Icon name="plus" size={20} weight={2.5}/>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  place: {position: "absolute", right: 8, bottom: 8},
  pill: {height: 44, borderRadius: 22, backgroundColor: colors.surface, boxShadow: "0px 2px 8px rgba(15, 23, 42, 0.2)"},
  round: {minWidth: 44, alignItems: "center", justifyContent: "center"},
  pressed: {opacity: 0.6},
  count: {paddingHorizontal: 8, backgroundColor: colors.text},
  countText: {fontSize: 16, fontWeight: "800", color: "#ffffff"},
  times: {fontSize: 14, fontWeight: "700", color: "#cbd5e1"},
  stepper: {flexDirection: "row", alignItems: "center"},
  step: {width: 42, height: 44, alignItems: "center", justifyContent: "center"},
  full: {opacity: 0.35},
  quantity: {minWidth: 24, fontSize: 16, fontWeight: "800", color: colors.text, textAlign: "center"},
});
