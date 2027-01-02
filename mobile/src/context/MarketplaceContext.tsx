import type {StoreDelivery} from "@shared/delivery/storeDelivery";
import type {Store} from "@shared/types/store";
import {createContext, use, useCallback, useEffect, useMemo, useState, type ReactNode} from "react";
import {useAuth} from "@/context/AuthContext";
import {useBackOnline} from "@/hooks/useOnline";
import {forgetHomeContent} from "@/services/catalog";
import {listenToCheckout} from "@/services/checkout";
import {forgetPrices, getStoreDeliveries} from "@/services/delivery";
import {listenToStores} from "@/services/stores";

/*
 * The live store list and what delivery costs this customer. Loaded once
 * here so every screen agrees and a store page opens without waiting.
 */
interface Marketplace {
  /* Null until the first answer. */
  stores: Store[] | null;
  failed: boolean;
  retry: () => void;
  /* Waits for a paid order to be confirmed. What was only for a first order then disappears. */
  watchOrder: (checkoutSessionId: string) => void;
  /* Goes up with each order confirmed since the app opened. */
  ordersPlaced: number;
  /* Empty for guests and customers without an address. */
  deliveries: Map<string, StoreDelivery>;
}

const NO_DELIVERIES = new Map<string, StoreDelivery>();
const MarketplaceContext = createContext<Marketplace | null>(null);

export function MarketplaceProvider({children}: {children: ReactNode}) {
  const {status, user, profile} = useAuth();
  const [stores, setStores] = useState<Store[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [watched, setWatched] = useState("");
  const [ordersPlaced, setOrdersPlaced] = useState(0);
  const [priceAttempt, setPriceAttempt] = useState(0);
  const [loaded, setLoaded] = useState<{owner: string; deliveries: Map<string, StoreDelivery>}>();

  useEffect(() => listenToStores(
    (next) => {
      setStores(next);
      setFailed(false);
    },
    (error) => {
      console.error("Unable to load stores", error);
      setFailed(true);
    },
  ), [attempt]);

  const uid = status === "ready" ? user?.uid : undefined;
  const address = uid ? profile?.defaultAddress ?? null : null;
  /* Another customer or address must never show the previous prices. */
  const owner = uid && address ? `${uid}:${address.latitude},${address.longitude}` : "";

  useEffect(() => {
    if (!uid || !address || !stores?.length) return;
    let current = true;
    getStoreDeliveries(uid, stores, address)
      .then((deliveries) => { if (current) setLoaded({owner, deliveries}); })
      .catch((error) => console.warn("Unable to load delivery prices", error));
    return () => { current = false; };
  }, [uid, address, owner, stores, ordersPlaced, priceAttempt]);

  /* Here and not on the "Order placed" page, which the customer can leave early. */
  useEffect(() => {
    if (!uid || !watched) return;
    return listenToCheckout(
      watched,
      (checkoutStatus) => {
        if (checkoutStatus !== "confirmed") return;
        forgetPrices();
        forgetHomeContent();
        setOrdersPlaced((number) => number + 1);
        setWatched("");
      },
      (error) => console.warn("Unable to follow the order", error),
    );
  }, [uid, watched]);

  const retry = useCallback(() => {
    setFailed(false);
    setAttempt((number) => number + 1);
  }, []);
  useBackOnline(() => {
    if (failed) retry();
    if (owner && loaded?.owner !== owner) setPriceAttempt((number) => number + 1);
  });

  const value = useMemo<Marketplace>(() => ({
    stores,
    failed,
    retry,
    watchOrder: setWatched,
    ordersPlaced,
    deliveries: owner && loaded?.owner === owner ? loaded.deliveries : NO_DELIVERIES,
  }), [stores, failed, retry, owner, loaded, ordersPlaced]);

  return <MarketplaceContext value={value}>{children}</MarketplaceContext>;
}

export function useMarketplace(): Marketplace {
  const value = use(MarketplaceContext);
  if (!value) throw new Error("useMarketplace needs MarketplaceProvider above it.");
  return value;
}
