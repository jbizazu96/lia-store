"use client";

import {useEffect, useState, type ReactNode} from "react";
import Image from "next/image";
import Link from "next/link";
import {Clock, ImageOff, Search, X} from "lucide-react";
import {rated} from "@/components/customer/home/StoreCard";
import {ProductPrice} from "@/components/ui/ProductPrice";
import {useLoad} from "@/hooks/useLoad";
import {promotionService} from "@/services/promotion/promotionService";
import {findProducts, findStores, SEARCH_FROM, type FoundProduct} from "@/services/search/catalogSearch";
import {keepSearch, keepStore, readRecentSearches, readRecentStores, saveRecentSearches, saveRecentStores, type RecentStore} from "@/services/search/recentSearches";
import {getOrderStatus} from "@/services/store/storeSchedule";
import {storeService} from "@/services/store/storeService";
import type {Store} from "@/types/store";
import {cityName} from "@/utils/cityName";
import {formatProductName} from "@/utils/productDisplay";
import {getProductImageUrl} from "../../../../shared/product/productImageSelector";
import {normalizeSearchTerm} from "../../../../shared/utils/searchTerm";
import {StoreLogo} from "./StoreLogo";

const TYPING_PAUSE_MS = 350;
const STORES = 3;
const PRODUCTS = 4;

export const searchAddress = (words: string) => `/search?q=${encodeURIComponent(words)}`;

interface RowProps {
  href: string;
  picture: ReactNode;
  name: string;
  line?: string;
  end?: ReactNode;
  onOpen: () => void;
  onRemove?: () => void;
}

function PanelRow({href, picture, name, line, end, onOpen, onRemove}: RowProps) {
  return (
    <li className="flex items-center rounded-2xl transition focus-within:bg-stone-100 hover:bg-stone-100">
      <Link href={href} onClick={onOpen} data-option className="flex min-h-14 min-w-0 flex-1 items-center gap-3.5 rounded-2xl px-2.5 py-2 outline-none focus-visible:ring-2 focus-visible:ring-orange-600">
        <span className="flex w-11 shrink-0 justify-center text-slate-700">{picture}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-slate-900">{name}</span>
          {line && <span className="block truncate text-sm text-slate-600">{line}</span>}
        </span>
        {end}
      </Link>
      {onRemove && <button type="button" onClick={onRemove} aria-label={`Remove ${name}`} className="mr-1.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-700 outline-none transition hover:bg-stone-200 focus-visible:ring-2 focus-visible:ring-orange-600"><X className="h-5 w-5" /></button>}
    </li>
  );
}

const storeFacts = (store: Store) => {
  const status = getOrderStatus(store);
  return [rated(store), status.isOpen ? "Open now" : status.isScheduleSet ? status.message : "Closed", cityName(store.city)].filter(Boolean).join(" • ");
};

const title = "px-2.5 pb-1.5 text-base font-bold text-slate-900";

function Recent({uid, onDone}: {uid?: string; onDone: () => void}) {
  const [searches, setSearches] = useState(() => readRecentSearches(uid));
  const [stores, setStores] = useState(() => readRecentStores(uid));
  const {data: now} = useLoad(stores.map(({id}) => id).join(","), () => Promise.all(stores.map(({id}) => storeService.getStore(id))));
  const keepSearches = (next: string[]) => { saveRecentSearches(uid, next); setSearches(next); };
  const keepStores = (next: RecentStore[]) => { saveRecentStores(uid, next); setStores(next); };

  if (searches.length + stores.length === 0) return <p className="px-2.5 pb-2 text-[15px] text-slate-600">Search for a store, a dish or a product.</p>;
  return (
    <>
      <h2 className={title}>Recent searches</h2>
      <ul>
        {stores.map((store) => {
          const found = now?.find((entry) => entry?.id === store.id);
          return <PanelRow key={store.id} href={`/store/${store.id}`} picture={<StoreLogo store={store} className="h-11 w-11" />} name={store.name.trim()} line={found ? storeFacts(found) : " "} onOpen={() => { keepStore(uid, store); onDone(); }} onRemove={() => keepStores(stores.filter(({id}) => id !== store.id))} />;
        })}
        {searches.map((search) => (
          <PanelRow key={search} href={searchAddress(search)} picture={<Clock className="h-6 w-6" aria-hidden="true" />} name={search} onOpen={() => { keepSearch(uid, search); onDone(); }} onRemove={() => keepSearches(searches.filter((other) => other !== search))} />
        ))}
      </ul>
    </>
  );
}

function Suggestions({uid, words, onDone}: {uid?: string; words: string; onDone: () => void}) {
  const term = normalizeSearchTerm(words);
  const [asked, setAsked] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setAsked(term), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [term]);
  /* The results page asks the same, and then has the answer already. */
  const {data} = useLoad(asked.length < SEARCH_FROM ? "" : `suggestions for ${asked}`, async () => {
    const [stores, products] = await Promise.all([findStores(asked, null), findProducts(asked, null)]);
    return {stores: stores.items.slice(0, STORES), products: products.items.slice(0, PRODUCTS)};
  });
  /* The last ones stay until the next are here, so that the panel doesn't jump. */
  const [last, setLast] = useState<{stores: Store[]; products: FoundProduct[]}>({stores: [], products: []});
  if (data && data !== last) setLast(data);

  return (
    <ul>
      <PanelRow href={searchAddress(words)} picture={<Search className="h-6 w-6" aria-hidden="true" />} name={`Search “${words}”`} onOpen={() => { keepSearch(uid, words); onDone(); }} />
      {last.stores.map((store) => (
        <PanelRow key={store.id} href={`/store/${store.id}`} picture={<StoreLogo store={store} className="h-11 w-11" />} name={store.name.trim()} line={storeFacts(store)} onOpen={() => { keepStore(uid, store); onDone(); }} />
      ))}
      {last.products.map(({product, store}) => {
        const image = getProductImageUrl(product, "card");
        return (
          <PanelRow
            key={product.id}
            href={`/store/${store.id}?product=${encodeURIComponent(product.id)}`}
            picture={image ? <Image src={image} alt="" width={44} height={44} className="h-11 w-11 rounded-lg object-contain mix-blend-multiply" /> : <ImageOff className="h-6 w-6 text-slate-400" aria-hidden="true" />}
            name={formatProductName(product.name)}
            line={store.name.trim()}
            end={<ProductPrice price={promotionService.getDiscountedPrice(product.price, product.promotion)} className="!font-bold text-slate-900" />}
            onOpen={() => { keepSearch(uid, words); onDone(); }}
          />
        );
      })}
    </ul>
  );
}

/** Below the search: the last ones, or what fits what is being typed. */
export function SearchPanel({uid, words, onDone}: {uid?: string; words: string; onDone: () => void}) {
  return normalizeSearchTerm(words).length < SEARCH_FROM ? <Recent uid={uid} onDone={onDone} /> : <Suggestions uid={uid} words={words} onDone={onDone} />;
}
