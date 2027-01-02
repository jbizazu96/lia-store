"use client";

import {use, useEffect, useMemo, useRef, useState, type ReactNode} from "react";
import {useSearchParams} from "next/navigation";
import {AnimatePresence} from "framer-motion";
import {CircleCheckBig, Search, X} from "lucide-react";
import {ProductDialog} from "@/components/customer/product/ProductDialog";
import {OpenProduct} from "@/components/customer/product/ProductLink";
import {CartCard} from "@/components/customer/cart/CartCard";
import {CustomerFulfillmentSelector} from "@/components/customer/store/CustomerFulfillmentSelector";
import {FarStoreDialog} from "@/components/customer/store/FarStoreDialog";
import {ALL, SALE, StoreAisles} from "@/components/customer/store/StoreAisles";
import {OrderWayCard} from "@/components/customer/store/OrderWayCard";
import {StoreCategories} from "@/components/customer/store/StoreCategories";
import {StoreProducts} from "@/components/customer/store/StoreProducts";
import {StoreRatings} from "@/components/customer/store/StoreRatings";
import {StoreSideInfo} from "@/components/customer/store/StoreSideInfo";
import {StoreTop} from "@/components/customer/store/StoreTop";
import {CustomerPageState} from "@/components/customer/ui/CustomerPageState";
import {Row} from "@/components/customer/ui/Row";
import {useCart} from "@/context/CartContext";
import {useCustomerStore} from "@/hooks/useCustomerStore";
import {useMarketplacePricingPolicy} from "@/hooks/useMarketplacePricingPolicy";
import {useOpenedProduct} from "@/hooks/useOpenedProduct";
import {useMenuPlace} from "@/hooks/useMenuPlace";
import {useStoreCart} from "@/hooks/useStoreCart";
import {useStoreProductList} from "@/hooks/useStoreProductList";
import {useWayToOrder} from "@/hooks/useWayToOrder";
import {isPickupLocationAllowed} from "@/services/pricing/pickupAvailability";
import {isCustomerVisibleProduct} from "../../../../../shared/product/productMapper";
import {productService} from "@/services/product/productService";
import type {Product} from "@/types/product";
import {restaurantMenu} from "../../../../../shared/store/restaurantMenu";
import {isNamedAll} from "../../../../../shared/store/storeCatalog";

const SEARCH_FROM = 2;
const TYPING_PAUSE_MS = 400;
/* Stores someone was already told are too far. Coming back from a product doesn't say it again. */
const toldTooFar = new Set<string>();
const REVIEWS = "reviews";

function LoadingProducts() {
  return (
    <div role="status" aria-label="Loading products" className="grid animate-pulse grid-cols-2 gap-4 sm:grid-cols-[repeat(auto-fill,minmax(160px,1fr))]">
      {Array.from({length: 8}, (_, index) => <div key={index}><div className="aspect-square rounded-2xl bg-stone-100" /><div className="mt-2 h-4 w-1/3 rounded bg-stone-100" /><div className="mt-1.5 h-4 w-4/5 rounded bg-stone-100" /></div>)}
    </div>
  );
}

export default function StorePage({params}: {params: Promise<{storeId: string}>}) {
  const {storeId} = use(params);
  const query = useSearchParams();
  const {items, fulfillmentType, setFulfillmentType} = useCart();
  const [wanted] = useWayToOrder();
  const [told] = useState(() => toldTooFar.has(storeId));
  const {
    store, categories, onSale, loading, resolvedStoreId, error,
    showDistanceWarning, distanceValue, closeDistanceWarning, openDistanceWarning, isOutsideDeliveryRadius: tooFar,
  } = useCustomerStore({
    storeId,
    distanceParam: query.get("distance"),
    deliveryFeeParam: query.get("deliveryFee"),
    estimatedTimeParam: query.get("estimatedTime"),
    skipDistanceWarning: told || query.get("skipDistanceWarning") === "1",
  });
  const pickupPolicy = useMarketplacePricingPolicy();
  const mayPickUp = Boolean(store?.pickupEnabled && isPickupLocationAllowed(pickupPolicy, store.pickupZoneAccessAllowed, store.distance));

  /* A store starts with what it can do. What was chosen for the cart from this store stays. */
  const startedFor = useRef("");
  const cartStoreId = items[0]?.storeId;
  useEffect(() => {
    if (!store || resolvedStoreId !== storeId || startedFor.current === storeId) return;
    if ((tooFar || wanted === "pickup") && !pickupPolicy) return;
    if (tooFar) {
      if (mayPickUp) setFulfillmentType("pickup");
    } else if (cartStoreId !== storeId) {
      setFulfillmentType(wanted === "pickup" && mayPickUp ? "pickup" : "delivery");
    }
    startedFor.current = storeId;
  }, [cartStoreId, mayPickUp, pickupPolicy, resolvedStoreId, setFulfillmentType, store, storeId, tooFar, wanted]);

  /* Someone who wants to pick up, and can, has nothing to be told. */
  const warns = showDistanceWarning && pickupPolicy !== null && !(wanted === "pickup" && mayPickUp);
  const stopWarning = () => {
    toldTooFar.add(storeId);
    closeDistanceWarning();
  };

  const cart = useStoreCart(store, () => {
    if (!tooFar || (fulfillmentType === "pickup" && mayPickUp)) return true;
    openDistanceWarning();
    return false;
  });

  const opened = useOpenedProduct();

  /* What is chosen is in the address, so that it is still there after looking at a product. */
  const chosen = query.get("show") === "sale" ? SALE : query.get("category") ?? ALL;
  const [words, setWords] = useState(() => query.get("search") ?? "");
  const [searched, setSearched] = useState(words.trim());
  useEffect(() => {
    const timer = setTimeout(() => setSearched(words.trim()), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [words]);
  const searching = words.trim().length >= SEARCH_FROM;

  const products = useRef<HTMLDivElement>(null);
  const choose = (id: string) => {
    const next = new URLSearchParams(query);
    next.delete("category");
    next.delete("show");
    next.delete("search");
    if (id === SALE) next.set("show", "sale");
    else if (id) next.set("category", id);
    window.history.replaceState(null, "", `/store/${storeId}${next.size ? `?${next}` : ""}`);
    setWords("");
    setSearched("");
    /* Back to the first product, if someone is further down. */
    if (products.current && products.current.getBoundingClientRect().top < 0) products.current.scrollIntoView({block: "start"});
  };

  const sorted = useMemo(() => [...categories].sort((first, second) => Number(isNamedAll(second)) - Number(isNamedAll(first)) || first.name.localeCompare(second.name, undefined, {sensitivity: "base"})), [categories]);
  const category = sorted.find(({id}) => id === chosen);
  const list = useStoreProductList(storeId, loading ? null
    : searching ? (searched.length >= SEARCH_FROM ? {searchTerm: searched} : null)
      : chosen === SALE ? {onSale: true}
        : chosen ? {categoryValues: [...new Set([chosen, category?.name].filter((value): value is string => Boolean(value)))]} : null);

  /* A restaurant shows its whole menu. Until that is here, or if it doesn't come, the first dishes of each category. */
  const restaurant = store?.storeKind === "restaurant";
  const [menu, setMenu] = useState<{storeId: string; dishes: Product[]} | null>(null);
  useEffect(() => {
    if (!restaurant) return;
    let active = true;
    productService.getStoreProducts(storeId)
      .then((dishes) => { if (active) setMenu({storeId, dishes: dishes.filter(isCustomerVisibleProduct)}); })
      .catch((cause) => console.error("Unable to load the whole menu:", cause));
    return () => { active = false; };
  }, [restaurant, storeId]);
  const parts = useMemo(() => !restaurant ? [] : restaurantMenu(menu?.storeId === storeId
    ? menu.dishes
    : [...new Map(categories.flatMap(({products: some}) => some).map((dish) => [dish.id, dish])).values()]), [categories, menu, restaurant, storeId]);
  const wholeMenu = restaurant && !searching && chosen !== SALE;
  const {place, goTo} = useMenuPlace(wholeMenu && !loading && parts.length ? [...parts.map(({id}) => id), REVIEWS] : []);
  const [showsFees, setShowsFees] = useState(false);
  const [showsInfo, setShowsInfo] = useState(query.get("info") === "1");

  if (loading || resolvedStoreId !== storeId) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 md:px-6 md:pt-5">
        <div className="-mx-4 h-36 animate-pulse bg-stone-100 md:mx-0 md:h-52 md:rounded-3xl" />
        <div className="mb-8 mt-10 h-9 w-64 animate-pulse rounded-lg bg-stone-100" />
        <LoadingProducts />
      </div>
    );
  }
  if (error || !store) {
    return <CustomerPageState kind="error" title="This store is unavailable" description={error ?? "The store may no longer be available in your area."} action={{label: "See other stores", href: "/home"}} />;
  }

  const titleOf = (entry: {name: string}) => isNamedAll(entry) ? "Products" : entry.name;
  const noun = restaurant ? "dishes" : "products";
  let content: ReactNode;
  if (wholeMenu) {
    content = parts.length === 0
      ? <p className="py-12 text-center text-slate-600">This restaurant has no dishes yet.</p>
      : (
        <div className="space-y-9">
          {parts.map(({id, title, dishes, row}) => (
            <div key={id} id={`menu-${id}`} className="scroll-mt-32 md:scroll-mt-36 xl:scroll-mt-[85px]">
              {row ? <Row title={title}><StoreProducts products={dishes} cart={cart} inRow /></Row> : (
                <section><h2 className="mb-3.5 text-xl font-bold tracking-tight md:text-2xl">{title}</h2><StoreProducts products={dishes} cart={cart} /></section>
              )}
            </div>
          ))}
          <section id={`menu-${REVIEWS}`} className="scroll-mt-32 md:scroll-mt-36 xl:scroll-mt-[85px]">
            <h2 className="mb-3.5 text-xl font-bold tracking-tight md:text-2xl">Reviews</h2>
            <StoreRatings rating={store.rating} count={store.reviewCount} />
          </section>
        </div>
      );
  } else if (!searching && chosen === ALL) {
    content = sorted.length === 0
      ? <p className="py-12 text-center text-slate-600">This store has no {noun} yet.</p>
      : (
        <div className="space-y-9">
          {sorted.map(({id, name, products: some, productCount = 0}) => some.length === 0 ? null : (
            <Row key={id} title={titleOf({name})} onSeeAll={productCount > some.length || some.length > 4 ? () => choose(id) : undefined}><StoreProducts products={some} cart={cart} inRow /></Row>
          ))}
        </div>
      );
  } else {
    content = (
      <section aria-live="polite">
        <h2 className="mb-4 text-xl font-bold tracking-tight md:text-2xl">{searching ? `“${words.trim()}”` : chosen === SALE ? "On sale" : category ? titleOf(category) : "Products"}</h2>
        {list.failed ? <CustomerPageState kind="error" title="This didn't load" description="Check your internet, then try again." action={{label: "Try again", onClick: list.retry}} compact />
          : !list.products ? <LoadingProducts />
            : list.products.length === 0 ? <p className="py-12 text-center text-slate-600">{searching ? `No ${noun} found. Try another word.` : `No ${noun} here right now.`}</p>
              : <StoreProducts products={list.products} cart={cart} />}
        {list.hasMore && <button type="button" onClick={() => void list.loadMore()} disabled={list.loadingMore} className="mx-auto mt-8 block h-11 rounded-full bg-stone-100 px-6 text-sm font-semibold transition hover:bg-stone-200 disabled:opacity-50">{list.loadingMore ? "Loading…" : "Show more"}</button>}
      </section>
    );
  }

  const search = (
    <label className="relative block flex-1">
      <span className="sr-only">Search {store.name.trim()}</span>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-slate-600" aria-hidden="true" />
      <input type="text" inputMode="search" enterKeyHint="search" value={words} onChange={(event) => setWords(event.target.value)} placeholder={`Search ${store.name.trim()}`} className="h-11 w-full truncate rounded-full bg-stone-100 pl-11 pr-11 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-600 focus:bg-white focus:ring-2 focus:ring-orange-600" />
      {words && <button type="button" onClick={() => setWords("")} aria-label="Clear the search" className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:bg-stone-200"><X className="h-4 w-4" /></button>}
    </label>
  );
  const wayChoice = (
    <CustomerFulfillmentSelector
      compact
      plain
      fulfillmentType={fulfillmentType}
      onChange={setFulfillmentType}
      storeId={store.id}
      storePickupEnabled={store.pickupEnabled === true}
      distanceMiles={store.distance}
      deliveryAvailable={!tooFar}
    />
  );
  /* On a menu a name leads to its part of the page; what is on sale is shown alone. */
  const goToPart = (id: string) => {
    if (id === SALE) return choose(SALE);
    if (!wholeMenu) choose(ALL);
    goTo(id);
  };

  const way = <OrderWayCard store={store} way={fulfillmentType} tooFar={tooFar} choice={wayChoice} onFees={() => setShowsFees(true)} />;
  const sideInfo = <StoreSideInfo store={store} onMore={() => setShowsInfo(true)} />;

  return (
    <OpenProduct value={opened.open}>
      <div className="mx-auto max-w-[1440px] px-4 md:px-6 md:pt-5">
        <StoreTop store={store} tooFar={tooFar} showsInfo={showsInfo} onInfo={setShowsInfo} search={search} showsFees={showsFees} onFees={setShowsFees} />
        {/* A restaurant's menu stands beside its dishes. A grocery's categories go across, above everything it sells. */}
        <div className="mt-5 grid grid-cols-1 gap-x-7 lg:grid-cols-[minmax(0,1fr)_330px] xl:mt-7 xl:grid-cols-[200px_minmax(0,1fr)_340px] xl:grid-rows-[auto_1fr]">
          <div className="contents lg:max-xl:block lg:max-xl:min-w-0 xl:contents">
            <div className={`min-w-0 xl:col-start-2 xl:row-start-1 ${restaurant ? "mb-3 xl:mb-7" : "mb-6 xl:mb-8"}`}>{way}</div>
            {restaurant ? (
              <div className="contents xl:col-start-1 xl:row-span-2 xl:row-start-1 xl:block">
                <div className="hidden border-b border-slate-200 pb-5 xl:mb-5 xl:block">{sideInfo}</div>
                <StoreAisles
                  label="Menu"
                  aisles={[...(onSale.length > 0 ? [{id: SALE, name: "On sale"}] : []), ...parts.map(({id, title}) => ({id, name: title})), {id: REVIEWS, name: "Reviews"}]}
                  chosen={searching ? "search:" : chosen === SALE ? SALE : place}
                  onChoose={goToPart}
                />
              </div>
            ) : <div className="hidden xl:col-start-1 xl:row-start-1 xl:mb-8 xl:block">{sideInfo}</div>}
            <div ref={products} className={`min-w-0 scroll-mt-32 md:scroll-mt-36 xl:row-start-2 ${restaurant ? "pt-3 xl:col-start-2 xl:scroll-mt-[85px] xl:pt-0" : "xl:col-span-2 xl:col-start-1"}`}>
              {!restaurant && (
                <StoreCategories
                  categories={sorted.filter((entry) => !isNamedAll(entry))}
                  hasSale={onSale.length > 0}
                  chosen={searching ? "search:" : category && isNamedAll(category) ? ALL : chosen}
                  onChoose={choose}
                />
              )}
              <div className={restaurant ? "" : "pt-7"}>
                {!restaurant && chosen === ALL && !searching && sorted.some(({freshnessEligible}) => freshnessEligible) && (
                  <p className="mb-6 flex items-center gap-2 text-sm font-medium text-emerald-800"><CircleCheckBig className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />Freshness guaranteed or your money back</p>
                )}
                {content}
              </div>
            </div>
          </div>
          <aside className="hidden lg:block xl:col-start-3 xl:row-span-2 xl:row-start-1"><CartCard besideStoreId={storeId} className="sticky top-[85px] max-h-[calc(100dvh-101px)]" /></aside>
        </div>
        <AnimatePresence>
          {opened.id && <ProductDialog key="product" productId={opened.id} known={opened.known} catalog={{store, categories, onSale}} cart={cart} onClose={opened.close} />}
        </AnimatePresence>
        <AnimatePresence>
          {warns && (
            <FarStoreDialog
              store={store}
              distance={distanceValue}
              mayPickUp={mayPickUp}
              onPickUp={() => {
                setFulfillmentType("pickup");
                stopWarning();
              }}
              onClose={stopWarning}
            />
          )}
        </AnimatePresence>
      </div>
    </OpenProduct>
  );
}
