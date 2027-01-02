"use client";

import {useEffect, useMemo, useState} from "react";
import Image from "next/image";
import {useReducedMotion} from "framer-motion";
import {ProductLink} from "@/components/customer/product/ProductLink";
import {SaleBadge} from "@/components/customer/ui/ProductTile";
import type {CustomerStoreCatalog} from "@/hooks/useStoreCatalogs";
import {promotionService} from "@/services/promotion/promotionService";
import {getOrderStatus} from "@/services/store/storeSchedule";
import type {Product} from "@/types/product";
import type {CustomerStore} from "@/types/view-models/customerStore";
import {formatProductName} from "@/utils/productDisplay";
import {resolveStoreKind} from "../../../../shared/config/storeKinds";
import {getProductImageUrl} from "../../../../shared/product/productImageSelector";
import {storePicks} from "../../../../shared/store/topCard";

/* Another order each time the site is opened. */
const SEED = String(Math.random());
const PICTURES_OF_ONE_STORE = 6;
/* Gray under the picture and orange under the words, so no orange shows around the picture's corners. */
const frame = "relative isolate h-[216px] overflow-hidden rounded-3xl bg-[linear-gradient(to_right,var(--color-stone-100)_30%,var(--color-orange-700)_30%)] sm:h-[250px] lg:h-[280px]";
/* Around the words on both. A phone's card is almost square, so it has its own. */
const ROADS = [
  {size: "sm:hidden", box: "0 0 358 216", width: 40, path: "M-20 190 C 90 198, 200 198, 400 184"},
  {size: "hidden sm:block", box: "0 0 1072 280", width: 64, path: "M380 250 C 620 268, 820 262, 920 178 C 985 120, 1010 50, 1130 26"},
];

/* LIA's road, behind the words. */
const CardRoad = () => ROADS.map(({size, box, width, path}) => (
  <svg key={size} viewBox={box} preserveAspectRatio="xMaxYMid slice" aria-hidden="true" className={`pointer-events-none absolute inset-0 -z-10 h-full w-full ${size}`}>
    <path d={path} fill="none" strokeWidth={width} className="stroke-orange-600" />
    <path d={path} fill="none" strokeWidth="2.5" strokeDasharray="12 14" strokeLinecap="round" className="stroke-white/50" />
  </svg>
));

function Slide({store, product, shown}: {store: CustomerStore; product: Product; shown: boolean}) {
  const {isOpen} = getOrderStatus(store);
  const dish = resolveStoreKind(store.storeKind) === "restaurant";
  const price = promotionService.getDiscountedPrice(product.price, product.promotion);
  const offer = promotionService.getOffer(product);
  const logo = store.logoImageVariants?.small || store.logoUrl;
  return (
    /* One is gone before the next one comes, so that their words never mix. */
    <ProductLink product={product} inert={!shown} className={`group absolute inset-0 flex items-stretch text-white outline-none transition-opacity duration-300 focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white ${shown ? "delay-300" : "opacity-0"}`}>
      <span className="relative block w-[44%] shrink-0 overflow-hidden bg-stone-100">
        <Image src={getProductImageUrl(product, "details") ?? ""} alt="" fill sizes="(max-width: 640px) 45vw, 480px" className={dish ? "object-cover" : "object-contain p-4 mix-blend-multiply sm:p-6"} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col items-start justify-center px-4 pb-4 sm:px-10 lg:px-14">
        <span className="flex max-w-full items-center gap-2 text-sm font-semibold">
          {logo && <Image src={logo} alt="" width={28} height={28} className="hidden h-7 w-7 rounded-full bg-white object-cover sm:block" />}
          <span className="truncate">{store.name.trim()}</span>
        </span>
        <span className="mt-1 line-clamp-2 text-balance text-[22px] font-bold leading-[26px] tracking-tight sm:mt-2 sm:text-4xl sm:leading-10">{formatProductName(product.name)}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 sm:mt-2">
          <b className="text-base sm:text-lg">${price.toFixed(2)}</b>
          {price < product.price && <s className="text-sm">${product.price.toFixed(2)}</s>}
          {offer && <SaleBadge>{offer}</SaleBadge>}
        </span>
        <span className="mt-3 inline-flex h-10 items-center rounded-full bg-white px-5 text-sm font-semibold text-orange-800 transition group-hover:bg-orange-50 sm:mt-4 sm:h-11 sm:px-6 sm:text-[15px]">{isOpen ? "Order now" : "Take a look"}</span>
      </span>
    </ProductLink>
  );
}

interface TopCardProps {
  catalogs: CustomerStoreCatalog[];
  /* Nothing is known yet: the card keeps its place. */
  loading: boolean;
  off: string[];
  seconds: number;
  most: number;
}

/** The stores nearby take turns here, each time with another product, as on the app's Home. The admin chooses which. */
export function TopCard({catalogs, loading, off, seconds, most}: TopCardProps) {
  const still = useReducedMotion();
  const [turn, setTurn] = useState(0);
  const [held, setHeld] = useState(false);
  const offKey = off.join();
  const slides = useMemo(() => {
    const hidden = offKey.split(",");
    const picks = storePicks(catalogs.filter(({store}) => !hidden.includes(store.id)), SEED).slice(0, most);
    /* With only one store, its products take turns instead. */
    return picks.length === 1 ? picks[0].products.slice(0, PICTURES_OF_ONE_STORE).map((product) => ({store: picks[0].store, products: [product]})) : picks;
  }, [catalogs, offKey, most]);

  const moves = slides.length > 1 && !held && !still;
  useEffect(() => {
    if (!moves) return;
    const timer = window.setTimeout(() => setTurn((current) => current + 1), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [moves, seconds, turn]);

  if (slides.length === 0) return loading ? <div aria-hidden="true" className={`${frame} animate-pulse !bg-none !bg-stone-100`} /> : null;
  const index = turn % slides.length;
  const round = Math.floor(turn / slides.length);

  return (
    <section aria-label="From stores near you" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)} onFocus={() => setHeld(true)} onBlur={() => setHeld(false)} className={frame}>
      <CardRoad />
      {slides.map(({store, products}, place) => (
        /* The ones that had their turn already hold their next product, out of sight. */
        <Slide key={`${store.id}-${slides.length > 1 && products.length === 1 ? products[0].id : ""}`} store={store} product={products[(place < index ? round + 1 : round) % products.length]} shown={place === index} />
      ))}
      {slides.length > 1 && (
        <div className="absolute bottom-0 right-3 flex sm:bottom-3 sm:right-6">
          {slides.map(({store}, place) => (
            <button key={place} type="button" onClick={() => setTurn(round * slides.length + place)} aria-label={`Show ${place + 1} of ${slides.length}: ${store.name.trim()}`} aria-current={place === index} className="group/dot flex h-6 items-center px-[3px] outline-none">
              <span className={`h-1.5 rounded-full transition-all group-focus-visible/dot:ring-2 group-focus-visible/dot:ring-white ${place === index ? "w-5 bg-white" : "w-1.5 bg-white/55 group-hover/dot:bg-white"}`} />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
