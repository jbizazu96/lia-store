"use client";

import {useMemo, useRef} from "react";
import Image from "next/image";
import Link from "next/link";
import {useInView} from "framer-motion";
import {Star} from "lucide-react";
import {SaveStore} from "@/components/customer/home/StoreCard";
import {SaleBadge} from "@/components/customer/ui/ProductTile";
import {useCustomerFavoriteStores} from "@/hooks/useCustomerFavoriteStores";
import {useHomeStores} from "@/hooks/useHomeStores";
import {useStoreCatalogs} from "@/hooks/useStoreCatalogs";
import type {CustomerStore} from "@/types/view-models/customerStore";
import {salesNear} from "../../../../shared/store/storeCatalog";

/* As many as useStoreCatalogs asks for. */
const MOST_STORES = 6;
const grid = "mt-4 grid grid-cols-2 gap-x-4 gap-y-7";

interface StoreTileProps {
  store: CustomerStore;
  /* What it takes off today. */
  offer?: string;
  saved: boolean;
  onSave: (storeId: string, saved: boolean) => Promise<void>;
}

function StoreTile({store, offer, saved, onSave}: StoreTileProps) {
  const name = store.name.trim();
  const picture = store.logoImageVariants?.medium || store.logoUrl || store.bannerImageVariants?.medium || store.bannerUrl;
  const {rating, reviewCount = 0} = store;
  return (
    <article className="relative min-w-0">
      <Link href={`/store/${store.id}${offer ? "?show=sale" : ""}`} className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-4">
        <span className="relative block aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-stone-100">
          {picture
            ? <Image src={picture} alt="" fill sizes="220px" className="object-cover transition duration-500 group-hover:scale-[1.03]" />
            : <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-5xl font-bold text-slate-300">{name.charAt(0).toUpperCase()}</span>}
        </span>
        <span className="mt-2.5 line-clamp-2 pr-9 text-base font-bold leading-5 text-slate-900">{name}</span>
        {reviewCount > 0 && <span className="mt-1 flex items-center gap-1 text-sm text-slate-600"><span className="sr-only">Rated </span>{(rating ?? 0).toFixed(1)}<Star className="h-3.5 w-3.5 fill-slate-600" aria-hidden="true" />({reviewCount})</span>}
        {offer && <span className="mt-1.5 block"><SaleBadge>{offer}</SaleBadge></span>}
      </Link>
      {/* Beside the name, just below the picture. */}
      <div className="pointer-events-none absolute inset-x-0 top-0">
        <div className="aspect-square" />
        <SaveStore store={store} saved={saved} onSave={onSave} className="pointer-events-auto float-right -mr-1.5 mt-0.5" />
      </div>
    </article>
  );
}

const Waiting = () => (
  <div role="status" aria-label="Loading stores" className="animate-pulse px-5 pb-10 pt-7">
    <div className="h-6 w-1/2 rounded bg-stone-100" />
    <div className={grid}>{[0, 1].map((tile) => <div key={tile} className="aspect-square rounded-2xl bg-stone-100" />)}</div>
  </div>
);

function Deals() {
  const {near, known, withoutAddress, problem} = useHomeStores();
  const {storeIds: savedIds, setFavorite} = useCustomerFavoriteStores();
  const settled = known || withoutAddress || Boolean(problem);
  const catalogs = useStoreCatalogs(useMemo(() => settled ? near : [], [settled, near]));
  const sales = useMemo(() => salesNear(catalogs), [catalogs]);
  const complete = settled && catalogs.length >= Math.min(near.length, MOST_STORES);

  /* Only the last answer tells that there is no sale. */
  if (!complete && sales.length === 0) return problem ? null : <Waiting />;
  const stores: {store: CustomerStore; offer?: string}[] = sales.length > 0 ? sales : near.slice(0, MOST_STORES).map((store) => ({store}));
  if (stores.length === 0) return null;
  const title = sales.length > 0 ? known ? "Deals near you" : "Deals today" : known ? "Stores near you" : "Stores";
  return (
    <section className="px-5 pb-12 pt-7">
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="text-[22px] font-extrabold leading-7 tracking-tight">{title}</h3>
        <Link href={sales.length > 0 ? "/home?show=sale" : "/home"} className="shrink-0 rounded text-sm font-semibold text-slate-900 underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-orange-600">See all</Link>
      </div>
      <div className={grid}>{stores.map(({store, offer}) => <StoreTile key={store.id} store={store} offer={offer} saved={savedIds.includes(store.id)} onSave={setFavorite} />)}</div>
    </section>
  );
}

/** Stores with a sale, asked for only once someone gets there. */
export function NotificationDeals() {
  const place = useRef<HTMLDivElement>(null);
  const reached = useInView(place, {once: true});
  return <div ref={place} className="shrink-0">{reached ? <Deals /> : <Waiting />}</div>;
}
