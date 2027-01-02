"use client";

import {useSyncExternalStore} from "react";
import type {FulfillmentType} from "@/types/fulfillment";

const KEY = "lia-way-to-order";
const listeners = new Set<() => void>();
let chosen: FulfillmentType | null = null;

const read = (): FulfillmentType => {
  if (chosen) return chosen;
  try {
    chosen = window.sessionStorage.getItem(KEY) === "pickup" ? "pickup" : "delivery";
  } catch {
    chosen = "delivery";
  }
  return chosen;
};

const choose = (way: FulfillmentType) => {
  chosen = way;
  try {
    window.sessionStorage.setItem(KEY, way);
  } catch {
    /* It is then only remembered until the page loads again. */
  }
  listeners.forEach((listener) => listener());
};

const follow = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Delivery or pickup, as chosen on Home, for as long as the browser tab is open. */
export function useWayToOrder(): [FulfillmentType, (way: FulfillmentType) => void] {
  return [useSyncExternalStore(follow, read, () => "delivery"), choose];
}
