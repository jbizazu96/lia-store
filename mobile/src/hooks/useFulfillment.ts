import {fulfillmentProblem} from "@shared/delivery/orderQuote";
import type {FulfillmentType} from "@shared/types/fulfillment";
import type {Store} from "@shared/types/store";
import {useAuth} from "@/context/AuthContext";
import {useCart} from "@/context/CartContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useLoad} from "@/hooks/useLoad";
import {getOrderPricing} from "@/services/delivery";

/* Delivery or pickup from one store: the chosen way, what isn't possible, and the prices. */
export function useFulfillment(store: Store | undefined) {
  const {user, profile} = useAuth();
  const {fulfillmentType} = useCart();
  const {deliveries} = useMarketplace();
  const address = profile?.defaultAddress ?? null;

  const pricing = useLoad(
    `order ${user?.uid} ${store?.id} ${address?.latitude},${address?.longitude}`,
    async () => user && store
      ? getOrderPricing(user.uid, store, address, deliveries.get(store.id)?.distanceMiles)
      : null,
  );
  const prices = pricing.data;
  const problems: Record<FulfillmentType, string> = {
    delivery: prices ? fulfillmentProblem("delivery", prices) : "",
    pickup: prices ? fulfillmentProblem("pickup", prices)
      : !user && store && !store.pickupEnabled ? "This store doesn't offer pickup." : "",
  };
  /* Use the only way that works, unless neither does. */
  const other = fulfillmentType === "delivery" ? "pickup" : "delivery";
  const type = problems[fulfillmentType] && !problems[other] ? other : fulfillmentType;
  return {address, type, problems, prices, failed: pricing.failed, reload: pricing.reload};
}
