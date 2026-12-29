import {doc, onSnapshot} from "@react-native-firebase/firestore";
import type {CartItem} from "@shared/types/cart";
import type {TrustedCheckoutPricing} from "@shared/types/checkoutPayment";
import type {FulfillmentType, ScheduledFulfillmentWindow} from "@shared/types/fulfillment";
import {callFunction, db} from "@/lib/firebase";
import type {CustomerAddress} from "@/services/account";

export interface PreparedPayment {
  orderId: string;
  orderNumber: string;
  checkoutSessionId: string;
  clientSecret: string;
  customerSessionClientSecret: string;
  /* Missing until the updated prepareCheckoutPayment function is deployed. */
  customerId?: string;
  pricing: TrustedCheckoutPricing;
}

export interface OrderRequest {
  type: FulfillmentType;
  items: CartItem[];
  address: CustomerAddress | null;
  /* Null means as soon as possible. */
  window: ScheduledFulfillmentWindow | null;
  contactName: string;
  contactPhone: string;
  instructions: string;
  tipCents: number;
}

/*
 * The app sends choices only. The server rebuilds every price, fee and tax,
 * so nothing here is trusted for the amount charged.
 */
function checkoutInput(order: OrderRequest) {
  const instructions = order.instructions.trim();
  const delivery = order.type === "delivery";
  return {
    fulfillmentType: order.type,
    fulfillmentTiming: order.window ? "scheduled" : "asap",
    ...(order.window ? {scheduledWindow: order.window} : {}),
    storeId: order.items[0]?.storeId,
    contactName: order.contactName.trim(),
    contactPhone: order.contactPhone,
    items: order.items.map((item) => ({
      productId: item.id,
      quantity: item.quantity,
      size: item.size ?? null,
      ...(item.lineId ? {lineId: item.lineId} : {}),
      ...(item.choices?.length ? {
        choices: item.choices.map(({groupId, choiceId}) => ({groupId, choiceId})),
      } : {}),
      ...(item.specialInstructions ? {specialInstructions: item.specialInstructions} : {}),
    })),
    ...(delivery ? {deliveryAddress: order.address} : {}),
    ...(instructions
      ? {[delivery ? "deliveryInstructions" : "pickupInstructions"]: instructions}
      : {}),
    tipAmountCents: delivery ? order.tipCents : 0,
  };
}

/* Creates the unpaid order, or returns the same one if nothing changed. */
export function preparePayment(order: OrderRequest): Promise<PreparedPayment> {
  return callFunction<PreparedPayment>("prepareCheckoutPayment", {
    ...checkoutInput(order),
    paymentClient: "mobile",
  });
}

export interface TaxRequest extends Pick<OrderRequest, "type" | "items" | "address"> {
  deliveryFeeCents: number;
  serviceFeeCents: number;
}

/* An estimate in cents. Payment calculates the tax again. */
export async function estimateTax(request: TaxRequest): Promise<number> {
  const {taxAmount} = await callFunction<{taxAmount: number}>("estimateCheckoutTax", {
    ...checkoutInput({
      ...request,
      window: null,
      instructions: "",
      tipCents: 0,
      /* Required by the server but not used for tax, and never saved. */
      contactName: "Tax estimate",
      contactPhone: "0000000000",
    }),
    deliveryFeeAmount: request.deliveryFeeCents,
    serviceFeeAmount: request.serviceFeeCents,
  });
  return taxAmount;
}

/* Stripe's webhook confirms the order. The app only watches for the result. */
export function listenToCheckout(
  checkoutSessionId: string,
  onStatus: (status: string) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(
    doc(db, "checkoutSessions", checkoutSessionId),
    (snapshot) => {
      const status = (snapshot.data() as {status?: unknown} | undefined)?.status;
      if (typeof status === "string") onStatus(status);
    },
    onError,
  );
}
