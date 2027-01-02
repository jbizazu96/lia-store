"use client";

import {useEffect, useRef, type ReactNode} from "react";
import Image from "next/image";
import {BadgePercent, LayoutGrid} from "lucide-react";

export const ALL = "";
export const SALE = "sale:";

export interface Aisle {
  id: string;
  name: string;
  picture?: ReactNode;
}

/** A grocery store's categories, after everything and what is on sale. */
export const groceryAisles = (categories: {id: string; name: string; iconUrl?: string}[], hasSale: boolean): Aisle[] => [
  {id: ALL, name: "All", picture: <LayoutGrid className="h-5 w-5" aria-hidden="true" />},
  ...(hasSale ? [saleAisle] : []),
  ...categories.map(({id, name, iconUrl}) => ({id, name, picture: iconUrl ? <Image src={iconUrl} alt="" width={28} height={28} className="h-7 w-7 object-contain" /> : null})),
];
const saleAisle: Aisle = {id: SALE, name: "On sale", picture: <BadgePercent className="h-5 w-5 text-orange-700" aria-hidden="true" />};

interface StoreAislesProps {
  label: string;
  aisles: Aisle[];
  chosen: string;
  onChoose: (id: string) => void;
}

/** The parts of a store's page: a list beside the products, or a line above them. */
export function StoreAisles({label, aisles, chosen, onChoose}: StoreAislesProps) {
  /* On a phone the chosen one comes into view in its line, without moving the page. */
  const line = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const current = line.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (line.current && current) line.current.scrollTo({left: current.offsetLeft - (line.current.clientWidth - current.offsetWidth) / 2, behavior: "smooth"});
  }, [chosen]);

  return (
    <nav aria-label={label} className="sticky top-[calc(57px+env(safe-area-inset-top))] z-20 -mx-4 bg-white/95 backdrop-blur-xl md:top-[69px] xl:top-[85px] xl:col-start-1 xl:row-span-2 xl:row-start-1 xl:mx-0 xl:max-h-[calc(100dvh-101px)] xl:self-start xl:overflow-y-auto xl:bg-transparent xl:backdrop-blur-none">
      <ul ref={line} className="relative flex gap-2 overflow-x-auto px-4 py-2.5 scrollbar-hide xl:block xl:space-y-1 xl:px-0 xl:py-0">
        {aisles.map(({id, name, picture}) => {
          const current = id === chosen;
          return (
            <li key={id} className="shrink-0">
              <button type="button" aria-pressed={current} onClick={() => onChoose(id)} className={`flex h-10 w-full items-center gap-2.5 rounded-full px-4 text-left text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-600 xl:h-auto xl:min-h-11 xl:rounded-xl xl:px-2.5 xl:py-1.5 ${current ? "bg-slate-900 font-semibold text-white xl:bg-orange-50 xl:text-orange-800" : "bg-stone-100 font-medium text-slate-800 hover:bg-stone-200 xl:bg-transparent xl:hover:bg-stone-100"}`}>
                {picture && <span className="hidden w-7 shrink-0 justify-center xl:flex">{picture}</span>}
                {name}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
