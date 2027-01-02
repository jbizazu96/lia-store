import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  startAfter,
  where,
} from "@react-native-firebase/firestore";
import {mapOrderData, type OrderDocument} from "@shared/order/orderMapper";
import type {Order} from "@shared/types/order";
import {isPaidConfirmedOrder} from "@shared/utils/orderPaymentVisibility";
import {callFunction, db} from "@/lib/firebase";
import {flushCart, type SavedCart} from "@/services/cart";

export const ORDERS_PER_PAGE = 20;

/* Only paid orders: the security rules refuse any wider question. */
function ordersOf(uid: string, after?: Date) {
  return query(
    collection(db, "orders"),
    where("customer.uid", "==", uid),
    where("checkoutStatus", "==", "confirmed"),
    where("payment.status", "==", "paid"),
    orderBy("createdAt", "desc"),
    ...(after ? [startAfter(after)] : []),
    limit(ORDERS_PER_PAGE),
  );
}

function toOrders(documents: {id: string; data: () => OrderDocument}[]): Order[] {
  return documents.map((document) => mapOrderData(document.id, document.data()));
}

/* The newest orders, live. */
export function listenToOrders(
  uid: string,
  onOrders: (orders: Order[]) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(ordersOf(uid), (snapshot) => onOrders(toOrders(snapshot.docs)), onError);
}

export async function getOlderOrders(uid: string, before: Date): Promise<Order[]> {
  return toOrders((await getDocs(ordersOf(uid, before))).docs);
}

/* One order, live. Null when it doesn't exist or isn't paid. */
export function listenToOrder(
  orderId: string,
  onOrder: (order: Order | null) => void,
  onError: (error: Error) => void,
): () => void {
  return onSnapshot(doc(db, "orders", orderId), (snapshot) => {
    const data = snapshot.data() as OrderDocument | undefined;
    onOrder(data && isPaidConfirmedOrder(data) ? mapOrderData(snapshot.id, data) : null);
  }, onError);
}

/* Which store an order is from, or "" when the order is gone. */
export async function getOrderStoreId(orderId: string): Promise<string> {
  const data = (await getDoc(doc(db, "orders", orderId))).data() as OrderDocument | undefined;
  return data ? mapOrderData(orderId, data).store.id : "";
}

/* The server asks Shipday for news and saves it to the order. */
export async function checkDelivery(orderId: string): Promise<void> {
  await callFunction("refreshDelivery", {orderId});
}

export async function getPickupCode(orderId: string): Promise<string> {
  return (await callFunction<{code: string}>("getCustomerPickupCode", {orderId})).code;
}

export interface DeliveryProof {
  signatureUrl: string | null;
  imageUrls: string[];
}

/* The links stop working after a short time, so never store them. */
export async function getDeliveryProof(orderId: string): Promise<DeliveryProof | null> {
  return (await callFunction<{proof: DeliveryProof | null}>("getCustomerDeliveryProof", {orderId})).proof;
}

/* The customer's stars for this order; 0 when not rated yet. */
export async function getRating(orderId: string): Promise<number> {
  const {review} = await callFunction<{review: {rating: number} | null}>("getCustomerStoreReview", {orderId});
  return review?.rating ?? 0;
}

export async function sendRating(orderId: string, rating: number): Promise<void> {
  await callFunction("submitCustomerStoreReview", {orderId, rating});
}

/* The server fills the saved cart again at today's prices. */
export async function orderAgain(orderId: string): Promise<SavedCart & {skippedProductNames: string[]}> {
  /* A cart change still waiting to be saved would overwrite the new cart. */
  await flushCart();
  return callFunction("repeatCustomerOrder", {orderId});
}
