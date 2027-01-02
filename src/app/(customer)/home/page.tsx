"use client";

import {useCallback, useEffect, useMemo, useState, type ReactNode} from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {useRouter, useSearchParams} from "next/navigation";
import {AnimatePresence} from "framer-motion";
import {ArrowLeft} from "lucide-react";
import {CategoryPills} from "@/components/customer/home/CategoryPills";
import {HomeWayToOrder} from "@/components/customer/home/HomeWayToOrder";
import {HomeWelcome} from "@/components/customer/home/HomeWelcome";
import {PromotionRow} from "@/components/customer/home/PromotionRow";
import {SaleCard} from "@/components/customer/home/SaleCard";
import {StoreCard} from "@/components/customer/home/StoreCard";
import {TopCard} from "@/components/customer/home/TopCard";
import {ProductDialog} from "@/components/customer/product/ProductDialog";
import {OpenProduct} from "@/components/customer/product/ProductLink";
import {CustomerPageState} from "@/components/customer/ui/CustomerPageState";
import {StoreProducts} from "@/components/customer/store/StoreProducts";
import {Row} from "@/components/customer/ui/Row";
import {useCustomerFavoriteStores} from "@/hooks/useCustomerFavoriteStores";
import {useCart} from "@/context/CartContext";
import {useHomeContent} from "@/hooks/useHomeContent";
import {useHomeStores} from "@/hooks/useHomeStores";
import {useOpenedProduct} from "@/hooks/useOpenedProduct";
import {useStoreCart} from "@/hooks/useStoreCart";
import {useStoreCatalogs, type CustomerStoreCatalog} from "@/hooks/useStoreCatalogs";
import {useWayToOrder} from "@/hooks/useWayToOrder";
import {formatDistance} from "@/services/delivery/distance";
import {isPickupLocationAllowed} from "@/services/pricing/pickupAvailability";
import type {Product} from "@/types/product";
import type {CustomerStore} from "@/types/view-models/customerStore";
import {resolveStoreKind} from "../../../../shared/config/storeKinds";
import {homeCategories, isNamedAll, mixedProducts, salesNear} from "../../../../shared/store/storeCatalog";

const FarStoreDialog = dynamic(
  () => import("@/components/customer/store/FarStoreDialog").then((module) => module.FarStoreDialog),
  {ssr: false},
);

/* Home shows a row of products for only the nearest stores, so that it stays short. */
const STORES_WITH_PRODUCTS = 3;
const PRODUCTS_IN_ROW = 14;
const grid = "grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3";

/* The same page with only some of the stores. */
const VIEWS: Record<string, {title: string; empty: string}> = {
  groceries: {title: "Groceries", empty: "No grocery stores here yet."},
  restaurants: {title: "Restaurants", empty: "No restaurants here yet."},
  sale: {title: "On sale", empty: "No store near you has a sale today."},
  saved: {title: "Saved stores", empty: "Tap the heart on a store to find it here again."},
  promotion: {title: "Stores with this offer", empty: "These stores aren't available near you."},
};

interface StorePartProps {
  catalog: CustomerStoreCatalog;
  /* A store that can't deliver here says so before anything goes in the cart. */
  far?: boolean;
  mayPickUp?: boolean;
}

function useCartWithWarning({catalog: {store}, far = false, mayPickUp = false}: StorePartProps) {
  const {fulfillmentType, setFulfillmentType} = useCart();
  const [warns, setWarns] = useState(false);
  const cart = useStoreCart(store, () => {
    if (!far || (mayPickUp && fulfillmentType === "pickup")) return true;
    setWarns(true);
    return false;
  });
  const warning = (
    <AnimatePresence>
      {warns && (
        <FarStoreDialog
          store={store}
          distance={store.distance}
          mayPickUp={mayPickUp}
          onPickUp={() => {
            setFulfillmentType("pickup");
            setWarns(false);
          }}
          onClose={() => setWarns(false)}
        />
      )}
    </AnimatePresence>
  );
  return {cart, warning};
}

function StoreRow({title, href, products, ...part}: StorePartProps & {title: string; href: string; products: Product[]}) {
  const {cart, warning} = useCartWithWarning(part);
  const {catalog: {store}, far, mayPickUp} = part;
  if (products.length === 0) return null;
  return (
    <>
      <Row title={title} note={far ? `${formatDistance(store.distance)} • ${mayPickUp ? "Pickup only" : "Too far to deliver to you"}` : undefined} href={href}><StoreProducts products={products} cart={cart} inRow /></Row>
      {warning}
    </>
  );
}

function OpenedProduct({opened: {id, known, close}, ...part}: StorePartProps & {opened: ReturnType<typeof useOpenedProduct>}) {
  const {cart, warning} = useCartWithWarning(part);
  return (
    <>
      <ProductDialog productId={id} known={known} catalog={part.catalog} cart={cart} showsStore onClose={close} />
      {warning}
    </>
  );
}

function Section({title, note, children}: {title: string; note?: string; children: ReactNode}) {
  return (
    <section>
      <h2 className="text-xl font-bold tracking-tight md:text-2xl">{title}</h2>
      {note && <p className="mt-0.5 text-sm text-slate-600">{note}</p>}
      <div className="mt-3.5">{children}</div>
    </section>
  );
}

function Loading() {
  return (
    <div role="status" aria-label="Loading stores" className={`animate-pulse ${grid}`}>
      {Array.from({length: 6}, (_, index) => (
        <div key={index}>
          <div className="aspect-[5/3] rounded-2xl bg-stone-100" />
          <div className="mt-3 h-4 w-3/5 rounded bg-stone-100" />
          <div className="mt-2 h-3.5 w-2/5 rounded bg-stone-100" />
        </div>
      ))}
    </div>
  );
}

export default function CustomerHomePage() {
  const params = useSearchParams();
  const [way] = useWayToOrder();
  const pickup = way === "pickup";
  const {ready, known, withoutAddress, near: delivering, far: tooFar, policy, problem, hasMore, loadingMore, loadMore} = useHomeStores();
  const {storeIds: savedIds, setFavorite} = useCustomerFavoriteStores();
  const {ready: contentReady, promotions, topCard, offTopCard} = useHomeContent();

  /* For pickup, every store where it is possible, however far its deliveries go. */
  const mayPickUp = useCallback((store: CustomerStore) =>
    policy?.pickupEnabled === true && store.pickupEnabled === true && (!known || isPickupLocationAllowed(policy, store.pickupZoneAccessAllowed, store.distance)), [known, policy]);
  const near = useMemo(() => pickup
    ? [...delivering, ...tooFar].filter(mayPickUp).sort((first, second) => first.distance - second.distance)
    : delivering, [pickup, delivering, tooFar, mayPickUp]);
  const far = pickup ? [] : tooFar;

  /* Until the nearest are known, their products aren't worth asking for. */
  const settled = known || withoutAddress || Boolean(problem);
  /* The categories are of every store, also the far ones. The rest of Home is only about the near ones. */
  const everyCatalog = useStoreCatalogs(useMemo(() => settled ? [...new Set([...near, ...delivering, ...tooFar])] : [], [settled, near, delivering, tooFar]));
  const catalogs = useMemo(() => everyCatalog.filter(({store}) => near.includes(store)), [everyCatalog, near]);
  const categories = useMemo(() => homeCategories(everyCatalog), [everyCatalog]);
  const sales = useMemo(() => salesNear(catalogs), [catalogs]);
  const offers = new Map(salesNear(everyCatalog).map(({store, offer}) => [store.id, offer]));

  /* A link to a product that this page doesn't know opens at its store. */
  const router = useRouter();
  const opened = useOpenedProduct();
  const openedCatalog = everyCatalog.find(({store}) => store.id === opened.known?.storeId);
  const unknownId = opened.id && !opened.known ? opened.id : "";
  useEffect(() => {
    if (unknownId) router.replace(`/product/${encodeURIComponent(unknownId)}`);
  }, [router, unknownId]);

  const categoryId = params.get("category");
  const category = categories.find(({id}) => id === categoryId);
  const promotionId = params.get("promotion");
  const view = promotionId ? "promotion" : params.get("show") ?? "";
  const filtered = view in VIEWS;
  const promotionStores = promotions.find(({id}) => id === promotionId)?.storeIds ?? [];

  const shows = (store: CustomerStore) => {
    switch (view) {
      case "groceries": return resolveStoreKind(store.storeKind) === "grocery";
      case "restaurants": return resolveStoreKind(store.storeKind) === "restaurant";
      case "saved": return savedIds.includes(store.id);
      case "promotion": return promotionStores.includes(store.id);
      default: return true;
    }
  };
  const nearShown = near.filter(shows);
  const farShown = far.filter(shows);

  const info = (store: CustomerStore) => ({
    store,
    delivery: known ? "ready" as const : settled ? "no-address" as const : "loading" as const,
    mayPickUp: mayPickUp(store),
    pickup,
  });

  const cards = (stores: CustomerStore[]) => (
    <div className={grid}>
      {stores.map((store) => (
        <StoreCard key={store.id} {...info(store)} first={store === nearShown[0]} saved={savedIds.includes(store.id)} onSave={setFavorite} offer={offers.get(store.id)} />
      ))}
    </div>
  );
  const storeCards = nearShown.length > 0 && cards(nearShown);
  const farther = farShown.length > 0 && (
    <Section title="Farther away" note="Too far for delivery to you. Some of them offer pickup.">
      {cards(farShown)}
    </Section>
  );

  let content: ReactNode;
  if (categoryId) {
    content = category ? (
      <>
        <PageTitle>{category.name}</PageTitle>
        {category.stores.map(({store, category: {products}}) => {
          const catalog = everyCatalog.find((entry) => entry.store.id === store.id);
          return catalog && <StoreRow key={store.id} catalog={catalog} title={store.name.trim()} href={`/store/${store.id}?category=${encodeURIComponent(category.id)}`} products={products} far={tooFar.includes(store)} mayPickUp={mayPickUp(store)} />;
        })}
      </>
    ) : <Loading />;
  } else if (view === "sale") {
    content = (
      <>
        <PageTitle>{VIEWS.sale.title}</PageTitle>
        {sales.length > 0
          ? <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">{sales.map((sale) => <SaleCard key={sale.store.id} {...sale} />)}</div>
          : settled && catalogs.length >= Math.min(near.length, 1) ? <Empty text={VIEWS.sale.empty} /> : <Loading />}
      </>
    );
  } else if (filtered) {
    content = (
      <>
        <PageTitle>{VIEWS[view].title}</PageTitle>
        {storeCards}
        {farther}
        {!storeCards && !farther && <Empty text={VIEWS[view].empty} />}
      </>
    );
  } else {
    content = (
      <>
        <TopCard
          catalogs={catalogs}
          loading={!contentReady || !settled || (near.length > 0 && catalogs.length === 0)}
          off={offTopCard}
          seconds={topCard.slideSeconds}
          most={topCard.storesShown}
        />
        <PromotionRow promotions={promotions} />
        {storeCards
          ? <Section title={pickup ? "Pick up at a store" : known ? "Stores near you" : "Stores"}>{storeCards}</Section>
          : !farther && <Empty text={pickup ? "No store near you offers pickup. Try delivery instead." : "Try another delivery address, or come back soon."} />}
        {sales.length > 0 && (
          <Row title="On sale now" href="/home?show=sale">
            {sales.map((sale) => <SaleCard key={sale.store.id} {...sale} className="w-[86%] shrink-0 snap-start sm:w-[380px]" />)}
          </Row>
        )}
        {catalogs.slice(0, STORES_WITH_PRODUCTS).map((catalog) => (
          <StoreRow key={catalog.store.id} catalog={catalog} title={`From ${catalog.store.name.trim()}`} href={`/store/${catalog.store.id}`} products={mixedProducts(catalog.categories).slice(0, PRODUCTS_IN_ROW)} />
        ))}
        {farther}
        {hasMore && (
          <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className="mx-auto block h-11 rounded-full bg-stone-100 px-6 text-sm font-semibold transition hover:bg-stone-200 disabled:opacity-50">
            {loadingMore ? "Loading…" : "Show more stores"}
          </button>
        )}
      </>
    );
  }

  return (
    <OpenProduct value={opened.open}>
      <div className="mx-auto max-w-[1320px] space-y-8 px-4 pt-5 md:space-y-10 md:px-8 md:pt-6">
        {!categoryId && !filtered && <HomeWelcome />}
        {!categoryId && <HomeWayToOrder className="lg:hidden" />}
        {categories.length > 0 && !filtered && (
          <CategoryPills chosen={categoryId} pills={categories.filter((entry) => !isNamedAll(entry)).map(({id, name, stores}) => ({
            id, name, iconUrl: stores[0].category.iconUrl,
            href: id === categoryId ? "/home" : `/home?category=${encodeURIComponent(id)}`,
          }))} />
        )}
        {problem && <p role="status" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">{problem}</p>}
        {ready ? content : <Loading />}
      </div>
      <AnimatePresence>
        {opened.id && openedCatalog && <OpenedProduct key="product" opened={opened} catalog={openedCatalog} far={tooFar.includes(openedCatalog.store)} mayPickUp={mayPickUp(openedCatalog.store)} />}
      </AnimatePresence>
    </OpenProduct>
  );
}

function PageTitle({children}: {children: string}) {
  return (
    <div className="flex items-center gap-3">
      <Link href="/home" aria-label="Back to all stores" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-100 transition hover:bg-stone-200"><ArrowLeft className="h-5 w-5" /></Link>
      <h1 className="text-2xl font-bold tracking-tight md:text-[32px] md:leading-10">{children}</h1>
    </div>
  );
}

const Empty = ({text}: {text: string}) => <CustomerPageState kind="empty" title="Nothing here yet" description={text} action={{label: "See all stores", href: "/home"}} compact />;
