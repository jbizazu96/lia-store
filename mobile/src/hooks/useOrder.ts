import {quoteOrder} from "@shared/delivery/orderQuote";
import {useCart} from "@/context/CartContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useFulfillment} from "@/hooks/useFulfillment";
import {subtotalCents} from "@/utils/cart";

/* The cart as an order: its store, how it can be received, and its fees. */
export function useOrder() {
  const {items} = useCart();
  const {stores} = useMarketplace();
  const storeId = items[0]?.storeId;
  const store = stores?.find(({id}) => id === storeId);
  const {address, type, problems, prices, failed, reload} = useFulfillment(store);
  const subtotal = subtotalCents(items);

  return {
    store,
    /* The store closed its account or was paused after the cart was filled. */
    storeGone: Boolean(stores && storeId && !store),
    address,
    type,
    problems,
    subtotal,
    prices,
    quote: prices ? quoteOrder(type, subtotal, prices) : null,
    failed,
    reload,
  };
}
