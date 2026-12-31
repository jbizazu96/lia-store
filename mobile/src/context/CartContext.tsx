import {joinCarts, replacedCartNotice} from "@shared/cart/guestCart";
import type {CartItem} from "@shared/types/cart";
import type {FulfillmentType} from "@shared/types/fulfillment";
import {createContext, use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from "react";
import {Alert, AppState} from "react-native";
import {useAuth} from "@/context/AuthContext";
import {flushCart, saveCartSoon, type SavedCart} from "@/services/cart";
import {getProduct} from "@/services/catalog";
import {readGuestCart, saveGuestCart} from "@/services/guestCart";
import {addLine, refreshCart, setLineQuantity, type NewCartLine} from "@/utils/cart";

/*
 * The customer's cart. Changes show at once and are saved to the account just
 * after, so the cart survives closing the app. Before sign-in it is kept on
 * the phone, and at sign-in it joins the account's cart.
 */
interface Cart extends SavedCart {
  /* Replaces the cart if it holds another store's products. Ask first. */
  add: (line: NewCartLine, quantity: number) => void;
  setQuantity: (key: string, quantity: number) => void;
  setFulfillmentType: (type: FulfillmentType) => void;
  clear: () => void;
  /* Shows a cart the server has already saved, from "Order again". */
  replace: (cart: SavedCart) => void;
  /* Brings prices and stock up to date and returns what changed. */
  refresh: () => Promise<string[]>;
}

interface State extends SavedCart {
  /* Empty for a guest. */
  owner: string;
  /* False while it is exactly what the server gave us. */
  changed: boolean;
  /* The store whose items made room for the ones added before signing in. */
  replacedStore?: string;
}

const NO_ITEMS: CartItem[] = [];
const CartContext = createContext<Cart | null>(null);

export function CartProvider({children}: {children: ReactNode}) {
  const {status, user, savedCart} = useAuth();
  const owner = user?.uid ?? "";
  const [state, setState] = useState<State | null>(null);

  /* Take the server's cart once per sign-in; after that ours is newer. */
  if (state && state.owner !== owner) setState(null);
  else if (!state && status === "signedOut") setState({...readGuestCart(), owner, changed: false});
  else if (!state && owner && savedCart) {
    const guest = readGuestCart();
    setState({...joinCarts(guest, savedCart), owner, changed: guest.items.length > 0});
  }

  const items = state?.items ?? NO_ITEMS;
  const fulfillmentType = state?.fulfillmentType ?? "delivery";
  const latestItems = useRef(items);
  useEffect(() => { latestItems.current = items; }, [items]);

  useEffect(() => {
    if (!state?.changed) return;
    const cart = {items: state.items, fulfillmentType: state.fulfillmentType};
    if (state.owner) saveCartSoon(cart);
    else saveGuestCart(cart);
  }, [state]);

  const replacedStore = state?.replacedStore;
  useEffect(() => {
    const storeName = latestItems.current[0]?.storeName;
    if (replacedStore && storeName) Alert.alert("Your cart changed", replacedCartNotice(replacedStore, storeName));
  }, [replacedStore]);

  useEffect(() => {
    const subscription = AppState.addEventListener("change", () => void flushCart());
    return () => subscription.remove();
  }, []);

  const change = useCallback((update: (cart: SavedCart) => Partial<SavedCart>) => {
    setState((current) => current && {...current, ...update(current), changed: true});
  }, []);

  const refresh = useCallback(async () => {
    const ids = [...new Set(latestItems.current.map(({id}) => id))];
    const products = new Map(await Promise.all(
      ids.map(async (id) => [id, await getProduct(id)] as const),
    ));
    const before = latestItems.current;
    const {items: after, changes} = refreshCart(before, products);
    if (JSON.stringify(after) !== JSON.stringify(before)) {
      change((cart) => ({items: refreshCart(cart.items, products).items}));
    }
    return changes;
  }, [change]);

  const value = useMemo<Cart>(() => ({
    items,
    fulfillmentType,
    add: (line, quantity) => change((cart) => ({items: addLine(cart.items, line, quantity)})),
    setQuantity: (key, quantity) => change((cart) => ({items: setLineQuantity(cart.items, key, quantity)})),
    setFulfillmentType: (type) => change(() => ({fulfillmentType: type})),
    clear: () => change(() => ({items: []})),
    replace: ({items: next, fulfillmentType: type}) => setState((current) =>
      current && {...current, items: next, fulfillmentType: type, changed: false}),
    refresh,
  }), [items, fulfillmentType, change, refresh]);

  return <CartContext value={value}>{children}</CartContext>;
}

export function useCart(): Cart {
  const value = use(CartContext);
  if (!value) throw new Error("useCart needs CartProvider above it.");
  return value;
}
