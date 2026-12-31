import type {Store} from "@shared/types/store";
import {useRouter} from "expo-router";
import {Alert} from "react-native";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import type {NewCartLine} from "@/utils/cart";

/*
 * Puts something in the cart. Guests can too: they sign in at checkout. Asks before
 * replacing a cart that holds another store's products.
 */
export function useAddToCart() {
  const router = useRouter();
  const {status} = useAuth();
  const cart = useCart();
  return (store: Pick<Store, "id">, line: NewCartLine, quantity: number, onAdded?: () => void) => {
    /* Signed in, but the account still needs something before it has a cart. */
    if (status !== "ready" && status !== "signedOut") {
      router.push("/sign-in");
      return;
    }
    const save = () => {
      cart.add(line, quantity);
      onAdded?.();
    };
    const other = cart.items[0];
    if (!other || other.storeId === store.id) {
      save();
      return;
    }
    Alert.alert(
      "Start a new cart?",
      `Your cart has items from ${other.storeName}. An order can only come from one store.`,
      [{text: "Keep my cart", style: "cancel"}, {text: "Start new cart", style: "destructive", onPress: save}],
    );
  };
}
