import {httpsCallable} from "@/lib/serverFunctions";
import {functions} from "@/lib/firebase";
import {loadCached, writeCached} from "@/services/cache/clientDataCache";
import type {HomeContent} from "../../../shared/types/homePromotion";

const KEY = "customer-home-content";
const TTL_MS = 5 * 60 * 1000;

async function load(): Promise<HomeContent> {
  return (await httpsCallable<unknown, HomeContent>(functions, "getCustomerHomePromotions")()).data;
}

let refreshing: Promise<HomeContent> | null = null;

/** What the admin chose for Home: the promotions and the card at the top. */
export const homePromotionClientService = {
  getContent: (again = false): Promise<HomeContent> => {
    if (!again) return loadCached(KEY, load, {ttlMs: TTL_MS});
    refreshing ??= load()
      .then((content) => writeCached(KEY, content, {ttlMs: TTL_MS}))
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  },
};
