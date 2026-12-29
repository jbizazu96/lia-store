import {useEffect, useMemo, useState} from "react";
import {AppState} from "react-native";
import {useAuth} from "@/context/AuthContext";
import {useMarketplace} from "@/context/MarketplaceContext";
import {useLoad} from "@/hooks/useLoad";
import {forgetHomeContent, getHomeContent, listenToHomeChanges} from "@/services/catalog";
import {forgetPrices} from "@/services/delivery";
import {nextMoment, notEnded, outsideDates} from "@/utils/home";

/* Phones can't wait longer than about 24 days in one go. */
const LONGEST_WAIT_MS = 24 * 60 * 60_000;

/*
 * The admin's promotions and top card choices. An open app asks again as
 * soon as the admin saves, and when the customer comes back to it, because
 * promotions can start by date. One that ends disappears at that moment, and
 * stores come and go on the top card at theirs.
 */
export function useHomeContent() {
  const {status, user} = useAuth();
  const {ordersPlaced} = useMarketplace();
  const uid = user?.uid;
  const {data, failed, reload} = useLoad(`home content ${status === "loading" ? status : uid ?? ""}`, () =>
    /* Wait to know who it is; asking twice would be a waste. */
    status === "loading" ? new Promise<never>(() => undefined) : getHomeContent(uid));
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const stop = listenToHomeChanges(() => {
      forgetHomeContent();
      /* A free delivery promotion changes what an order costs. */
      forgetPrices();
      void reload();
    });
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") return;
      setNow(Date.now());
      void reload();
    });
    return () => {
      stop();
      subscription.remove();
    };
  }, [reload]);

  /* After an order, first-order promotions go away. */
  useEffect(() => { if (ordersPlaced) void reload(); }, [ordersPlaced, reload]);

  const next = data && nextMoment([
    ...data.promotions.map(({endsAt}) => endsAt),
    ...Object.values(data.topCardDates ?? {}).flatMap(({startsAt, endsAt}) => [startsAt, endsAt]),
  ], now);
  useEffect(() => {
    if (!next) return;
    const timer = setTimeout(() => setNow(Date.now()), Math.min(LONGEST_WAIT_MS, Math.max(0, next - Date.now())));
    return () => clearTimeout(timer);
  }, [next, now]);

  const content = useMemo(() => data && {
    ...data,
    promotions: notEnded(data.promotions, now),
    hiddenStoreIds: [...data.hiddenStoreIds, ...outsideDates(data.topCardDates ?? {}, now)],
  }, [data, now]);
  return {content, failed, reload};
}
