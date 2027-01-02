"use client";

import {useEffect, useMemo, useState} from "react";
import {homePromotionClientService} from "@/services/promotion/homePromotionClientService";
import {outsideDates} from "../../shared/store/topCard";
import {DEFAULT_TOP_CARD, type HomeContent} from "../../shared/types/homePromotion";

const STALE_AFTER_MS = 10 * 60 * 1000;
const CHECK_EVERY_MS = 60_000;

/** The admin's promotions and top card, as they are now. Asked for again when someone comes back after a while. */
export function useHomeContent() {
  const [content, setContent] = useState<HomeContent | null>(null);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    let loadedAt = 0;
    const load = async (again: boolean) => {
      try {
        const result = await homePromotionClientService.getContent(again);
        if (!active) return;
        loadedAt = Date.now();
        setContent(result);
      } catch {
        /* Home works without it, and what was there stays. */
      } finally {
        if (active) setReady(true);
      }
    };
    void load(false);
    const check = () => {
      if (document.visibilityState !== "visible") return;
      setNow(Date.now());
      if (navigator.onLine && Date.now() - loadedAt >= STALE_AFTER_MS) void load(true);
    };
    const timer = window.setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", check);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return useMemo(() => ({
    ready,
    promotions: (content?.promotions ?? []).filter(({endsAt}) => endsAt === null || Date.parse(endsAt) > now),
    topCard: content?.topCard ?? DEFAULT_TOP_CARD,
    /* Stores the admin took off the top card, or whose dates are over or still to come. */
    offTopCard: [...content?.hiddenStoreIds ?? [], ...outsideDates(content?.topCardDates ?? {}, now)],
  }), [content, now, ready]);
}
