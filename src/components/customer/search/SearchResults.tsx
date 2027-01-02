"use client";

import {useEffect, useMemo, useRef, type ComponentProps} from "react";
import Link from "next/link";
import {AnimatePresence} from "framer-motion";
import {HomeWayToOrder} from "@/components/customer/home/HomeWayToOrder";
import {SaveStore, StoreCard, storeLine} from "@/components/customer/home/StoreCard";
import {OpenProduct} from "@/components/customer/product/ProductLink";
import {OpenedProduct, StoreRow} from "@/components/customer/store/StorePart";
import {CustomerPageState} from "@/components/customer/ui/CustomerPageState";
import {Row} from "@/components/customer/ui/Row";
import {useAuth} from "@/context/AuthContext";
import {useCustomerFavoriteStores} from "@/hooks/useCustomerFavoriteStores";
import {deliversHere} from "@/hooks/useHomeStores";
import {useLoad} from "@/hooks/useLoad";
import {useMarketplacePricingPolicy} from "@/hooks/useMarketplacePricingPolicy";
import {useMeasuredStores} from "@/hooks/useMeasuredStores";
import {useProductOverPage} from "@/hooks/useOpenedProduct";
import {usePages} from "@/hooks/usePages";
import {useWayToOrder} from "@/hooks/useWayToOrder";
import {isPickupLocationAllowed} from "@/services/pricing/pickupAvailability";
import {productService} from "@/services/product/productService";
import {findProducts, findStores} from "@/services/search/catalogSearch";
import {keepStore} from "@/services/search/recentSearches";
import {getOrderStatus} from "@/services/store/storeSchedule";
import type {Product} from "@/types/product";
import type {Store} from "@/types/store";
import type {CustomerStore} from "@/types/view-models/customerStore";
import {SearchCategories} from "./SearchCategories";
import {StoreLogo} from "./StoreLogo";

const noProducts = {categories: [], onSale: []};

function Loading() {
  return (
    <div role="status" aria-label="Searching" className="animate-pulse space-y-9">
      {[0, 1].map((row) => (
        <div key={row}>
          <div className="mb-4 flex items-center gap-3"><div className="h-11 w-11 rounded-full bg-stone-100" /><div className="h-5 w-44 rounded bg-stone-100" /></div>
          <div className="flex gap-4 overflow-hidden">
            {Array.from({length: 7}, (_, index) => <div key={index} className="w-[146px] shrink-0 sm:w-[172px]"><div className="aspect-square rounded-2xl bg-stone-100" /><div className="mt-2 h-4 w-1/3 rounded bg-stone-100" /><div className="mt-1.5 h-4 w-4/5 rounded bg-stone-100" /></div>)}
          </div>
        </div>
      ))}
    </div>
  );
}

function StoreHeading({store, line, saved, onSave}: {store: CustomerStore; line: string} & Pick<ComponentProps<typeof SaveStore>, "saved" | "onSave">) {
  return (
    <div className="relative flex min-w-0 flex-1 items-center gap-3.5">
      <StoreLogo store={store} className="h-[52px] w-[52px]" />
      <div className="min-w-0">
        <div className="flex items-center gap-1">
          {/* The whole heading leads to the store, except for the heart. */}
          <h2 className="min-w-0 truncate text-lg font-bold tracking-tight md:text-xl"><Link href={`/store/${store.id}`} className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:ring-2 focus-visible:after:ring-orange-600">{store.name.trim()}</Link></h2>
          <SaveStore store={store} saved={saved} onSave={onSave} className="relative z-10 -my-1" />
        </div>
        <p className="text-sm leading-5 text-slate-600">{line}</p>
      </div>
    </div>
  );
}

function More({name, failed, loading, onMore}: {name: string; failed: boolean; loading: boolean; onMore: () => Promise<void>}) {
  return (
    <div className="text-center">
      {failed && !loading && <p role="alert" className="mb-3 text-sm text-slate-600">We couldn&apos;t load more {name}. Check your internet, then try again.</p>}
      <button type="button" onClick={() => void onMore()} disabled={loading} className="h-11 rounded-full bg-stone-100 px-6 text-sm font-semibold outline-none transition hover:bg-stone-200 focus-visible:ring-2 focus-visible:ring-orange-600 disabled:opacity-50">
        {loading ? "Loading…" : failed ? "Try again" : `Show more ${name}`}
      </button>
    </div>
  );
}

/** What was found for one search. `term` is how the server writes it, `words` how the customer did. */
export function SearchResults({term, words}: {term: string; words: string}) {
  const {user} = useAuth();
  const uid = user?.uid;
  const stores = usePages((after) => findStores(term, after));
  const products = usePages((after) => findProducts(term, after));
  const [way] = useWayToOrder();
  const pickup = way === "pickup";
  const policy = useMarketplacePricingPolicy();
  const {storeIds: savedIds, setFavorite} = useCustomerFavoriteStores();
  const opened = useProductOverPage();

  const here = stores.items !== null && products.items !== null;
  const all = useMemo<Store[]>(() => stores.items && products.items
    ? [...new Map([...stores.items, ...products.items.map(({store}) => store)].map((store) => [store.id, store])).values()]
    : [], [stores.items, products.items]);
  const measured = useMeasuredStores(all);

  const found = Boolean(stores.items?.length || products.items?.length);
  /* A store opened from here comes back in the search's recent ones. */
  const latest = useRef(all);
  useEffect(() => { latest.current = all; });
  useEffect(() => () => {
    const store = latest.current.find(({id}) => window.location.pathname === `/store/${id}`);
    if (store) keepStore(uid, store);
  }, [uid]);

  const info = (id: string) => {
    const {store, delivery} = measured.get(id)!;
    const known = delivery === "ready";
    const mayPickUp = policy?.pickupEnabled === true && store.pickupEnabled === true && (!known || isPickupLocationAllowed(policy, store.pickupZoneAccessAllowed, store.distance));
    const far = known && !deliversHere(store);
    return {store, delivery, mayPickUp, pickup: pickup && mayPickUp, far};
  };
  /* First where someone can order now, then the closed ones, then the ones too far away. Each nearest first. */
  const rank = ({store, far, pickup: picksUp}: ReturnType<typeof info>) =>
    (far && !picksUp ? 4 : 0) + (getOrderStatus(store).isOpen ? 0 : 2) + (pickup && !picksUp ? 1 : 0);
  const sorted = (ids: string[]) => ids.map(info).sort((first, second) => rank(first) - rank(second) || first.store.distance - second.store.distance);

  const productsOf = new Map<string, Product[]>();
  products.items?.forEach(({product, store}) => productsOf.set(store.id, [...(productsOf.get(store.id) ?? []), product]));

  const openedStoreId = opened.known?.storeId ?? "";
  const {data: preview = noProducts} = useLoad(openedStoreId && `products of ${openedStoreId}`, () => productService.getStorePreview(openedStoreId));
  const openedInfo = measured.has(openedStoreId) ? info(openedStoreId) : null;

  const title = <h1 className="break-words text-2xl font-bold tracking-tight md:text-[32px] md:leading-10">Results for “{words}”</h1>;
  const failed = [stores, products].filter((list) => list.items === null && list.failed);
  if (failed.length > 0) {
    return <>{title}<CustomerPageState kind="error" title="We couldn't search right now" description="Check your internet, then try again." action={{label: "Try again", onClick: () => failed.forEach(({loadMore}) => void loadMore())}} compact /></>;
  }
  /* The order depends on the distances, so wait for the first ones instead of moving things around. */
  if (!here || (found && [...measured.values()].every(({delivery}) => delivery === "loading"))) return <>{title}<Loading /></>;
  if (!found) {
    return (
      <>
        <CustomerPageState kind="search-empty" title={`Nothing found for “${words}”`} description="Check the spelling, or try a shorter word." compact />
        <SearchCategories />
      </>
    );
  }

  const storeCards = sorted(stores.items!.map(({id}) => id));
  const alone = productsOf.size === 0;
  const cards = storeCards.map(({store, delivery, mayPickUp, pickup: picksUp}) => (
    <StoreCard key={store.id} store={store} delivery={delivery} mayPickUp={mayPickUp} pickup={picksUp} saved={savedIds.includes(store.id)} onSave={setFavorite} className={alone ? "" : "w-[78%] shrink-0 snap-start sm:w-[300px]"} />
  ));

  return (
    <OpenProduct value={opened.open}>
      {title}
      <HomeWayToOrder className="lg:hidden" />
      {cards.length > 0 && (
        <div className="space-y-5">
          {alone
            ? <section><h2 className="mb-3.5 text-xl font-bold tracking-tight md:text-2xl">Stores</h2><div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">{cards}</div></section>
            : <Row title="Stores">{cards}</Row>}
          {stores.hasMore && <More name="stores" failed={stores.failed} loading={stores.loading} onMore={stores.loadMore} />}
        </div>
      )}
      {productsOf.size > 0 && (
        <div className="divide-y divide-slate-200">
          {sorted([...productsOf.keys()]).map((entry) => (
            <div key={entry.store.id} className="py-7 first:pt-0">
              <StoreRow
                catalog={{store: entry.store, ...noProducts}}
                title={entry.store.name.trim()}
                heading={<StoreHeading store={entry.store} line={storeLine(entry)} saved={savedIds.includes(entry.store.id)} onSave={setFavorite} />}
                href={`/store/${entry.store.id}?search=${encodeURIComponent(words)}`}
                products={productsOf.get(entry.store.id)!}
                far={entry.far}
                mayPickUp={entry.mayPickUp}
              />
            </div>
          ))}
        </div>
      )}
      {products.hasMore && <More name="products" failed={products.failed} loading={products.loading} onMore={products.loadMore} />}
      <AnimatePresence>
        {opened.id && openedInfo && <OpenedProduct key="product" opened={opened} catalog={{store: openedInfo.store, ...preview}} far={openedInfo.far} mayPickUp={openedInfo.mayPickUp} />}
      </AnimatePresence>
    </OpenProduct>
  );
}
