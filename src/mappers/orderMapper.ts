/* The mapping itself is in shared/, which the mobile app uses too. */
import type {DocumentData, DocumentSnapshot} from "firebase/firestore";
import {mapOrderData} from "../../shared/order/orderMapper";
import type {Order} from "@/types/order";

export {mapOrderData};

/**
 * Converts a Firestore order document into the shared Order domain model.
 */
export function mapFirestoreOrder(document: DocumentSnapshot<DocumentData>): Order {
  const data = document.data();
  if (!data) {
    throw new Error("Order document does not exist.");
  }
  return mapOrderData(document.id, data);
}
