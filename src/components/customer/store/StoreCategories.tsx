"use client";

import {useEffect, useRef, useState, type ReactNode} from "react";
import Image from "next/image";
import {BadgePercent, LayoutGrid, ShoppingBasket} from "lucide-react";
import {Row} from "@/components/customer/ui/Row";
import {ALL, SALE, StoreAisles} from "./StoreAisles";

interface StoreCategoriesProps {
  categories: {id: string; name: string; iconUrl?: string}[];
  hasSale: boolean;
  chosen: string;
  onChoose: (id: string) => void;
}

/** What a grocery store sells, with the pictures chosen in the admin. Once they scroll away, their names stay at the top. */
export function StoreCategories({categories, hasSale, chosen, onChoose}: StoreCategoriesProps) {
  const tiles = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const box = tiles.current;
    if (!box) return;
    const watch = new IntersectionObserver(([entry]) => setGone(!entry.isIntersecting && entry.boundingClientRect.top < 0), {rootMargin: "-90px 0px 0px"});
    watch.observe(box);
    return () => watch.disconnect();
  }, []);

  const icon = "h-9 w-9";
  const all: {id: string; name: string; picture: ReactNode}[] = [
    {id: ALL, name: "All", picture: <LayoutGrid className={icon} strokeWidth={1.6} />},
    ...(hasSale ? [{id: SALE, name: "On sale", picture: <BadgePercent className={`${icon} text-orange-700`} strokeWidth={1.6} />}] : []),
    ...categories.map(({id, name, iconUrl}) => ({id, name, picture: iconUrl
      ? <Image src={iconUrl} alt="" width={56} height={56} className="h-14 w-14 object-contain" />
      : <ShoppingBasket className={icon} strokeWidth={1.6} />})),
  ];
  return (
    <>
      <nav ref={tiles} aria-label="Categories">
        <Row label="Categories" fades className="gap-1.5 sm:gap-3">
          {all.map(({id, name, picture}) => {
            const current = id === chosen;
            return (
              <button key={id} type="button" aria-pressed={current} onClick={() => onChoose(id)} className="group flex w-[84px] shrink-0 snap-start flex-col items-center gap-2 rounded-2xl text-center outline-none sm:w-24">
                <span aria-hidden="true" className={`flex h-[76px] w-[76px] items-center justify-center rounded-2xl border transition group-focus-visible:ring-2 group-focus-visible:ring-orange-600 sm:h-[84px] sm:w-[84px] ${current ? "border-orange-700 bg-orange-50" : "border-transparent bg-stone-100 group-hover:bg-stone-200/80"}`}>{picture}</span>
                <span className={`line-clamp-2 text-[13px] leading-[17px] ${current ? "font-bold text-slate-900" : "font-medium text-slate-800"}`}>{name}</span>
              </button>
            );
          })}
        </Row>
      </nav>
      {/* Takes no room, so that nothing jumps when it comes. */}
      <div className={`sticky top-[calc(57px+env(safe-area-inset-top))] z-20 h-0 transition-[opacity,visibility] duration-200 md:top-[69px] ${gone ? "" : "invisible opacity-0"}`}>
        <StoreAisles label="Categories by name" aisles={all} chosen={chosen} onChoose={onChoose} line />
      </div>
    </>
  );
}
