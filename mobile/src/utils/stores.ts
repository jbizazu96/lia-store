import {storeKindConfig} from "@shared/config/storeKinds";
import type {StoreDelivery} from "@shared/delivery/storeDelivery";
import {getStoreStatus} from "@shared/store/storeSchedule";
import type {Store} from "@shared/types/store";
import {formatMoney} from "@shared/utils/formatMoney";
import {formatDistance} from "@shared/delivery/distance";

/* "West African" for a restaurant that says so, otherwise "Restaurant" or "Grocery". */
export function storeTypeLabel({storeKind, cuisineType}: Pick<Store, "storeKind" | "cuisineType">): string {
  const {shortLabel, cuisineTypes} = storeKindConfig(storeKind);
  return cuisineTypes.find(({value}) => value === cuisineType && value !== "other")?.label ?? shortLabel;
}

/* "Open until 10 PM", "Closed · Opens at 9 AM" or "Closed today". */
export function storeHours({schedule, isOpen}: Pick<Store, "schedule" | "isOpen">): string {
  const status = getStoreStatus(schedule, isOpen);
  const short = (text: string) => text.replace(":00", "");
  if (status.isOpen) return status.closingTime ? `Open until ${short(status.closingTime)}` : "Open";
  if (!status.isScheduleSet) return "Closed";
  return status.message.startsWith("Closed") ? status.message : `Closed · ${short(status.message)}`;
}

export function deliverySummary(delivery: StoreDelivery): string {
  if (!delivery.canDeliver) return `${formatDistance(delivery.distanceMiles)} · Too far for delivery`;
  const fee = delivery.deliveryFee === 0 ? "Free delivery" : `${formatMoney(delivery.deliveryFee)} delivery`;
  return `${fee} · ${delivery.estimatedTime} · ${formatDistance(delivery.distanceMiles)}`;
}

/* Stores that deliver here first, nearest first; the rest keep their order. */
export function sortStores(stores: Store[], deliveries: Map<string, StoreDelivery>): Store[] {
  const rank = ({id}: Store) => {
    const delivery = deliveries.get(id);
    if (!delivery) return 1;
    return delivery.canDeliver ? 0 : 2;
  };
  return [...stores].sort((first, second) =>
    rank(first) - rank(second)
    || (deliveries.get(first.id)?.distanceMiles ?? 0) - (deliveries.get(second.id)?.distanceMiles ?? 0));
}

/* Stores that can't deliver here, apart from the rest. Without an address, none is far. */
export function splitStores(stores: Store[], deliveries: Map<string, StoreDelivery>): {near: Store[]; far: Store[]} {
  const isFar = ({id}: Store) => deliveries.get(id)?.canDeliver === false;
  return {near: stores.filter((store) => !isFar(store)), far: stores.filter(isFar)};
}

/* The same limits as the website. Nothing to say between a few and many. */
export function stockNote(stock: number): {text: string; low: boolean} | null {
  if (stock <= 0) return null;
  if (stock <= 5) return {text: `Only ${stock} left`, low: true};
  return stock > 20 ? {text: "Many in stock", low: false} : null;
}
