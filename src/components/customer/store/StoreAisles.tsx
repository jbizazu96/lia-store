"use client";

import {useEffect, useRef} from "react";

export const ALL = "";
export const SALE = "sale:";

export interface Aisle {
  id: string;
  name: string;
}

interface StoreAislesProps {
  label: string;
  aisles: Aisle[];
  chosen: string;
  onChoose: (id: string) => void;
  /* Always the line, also on a wide screen. */
  line?: boolean;
}

/** The parts of a store's page: a list beside the products, or a line above them. */
export function StoreAisles({label, aisles, chosen, onChoose, line = false}: StoreAislesProps) {
  /* On a phone the chosen one comes into view in its line, without moving the page. */
  const names = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const current = names.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (names.current && current) names.current.scrollTo({left: current.offsetLeft - (names.current.clientWidth - current.offsetWidth) / 2, behavior: "smooth"});
  }, [chosen]);

  return (
    <nav aria-label={label} className={`-mx-4 bg-white/95 backdrop-blur-xl ${line ? "md:mx-0" : "sticky top-[calc(57px+env(safe-area-inset-top))] z-20 md:top-[69px] xl:top-[85px] xl:mx-0 xl:max-h-[calc(100dvh-101px)] xl:self-start xl:overflow-y-auto xl:bg-transparent xl:backdrop-blur-none"}`}>
      <ul ref={names} className={`relative flex gap-2 overflow-x-auto px-4 py-2.5 scrollbar-hide ${line ? "md:px-0" : "xl:block xl:space-y-1 xl:px-0 xl:py-0"}`}>
        {aisles.map(({id, name}) => {
          const current = id === chosen;
          return (
            <li key={id} className="shrink-0">
              <button type="button" aria-pressed={current} onClick={() => onChoose(id)} className={`flex h-10 w-full items-center rounded-full px-4 text-left text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-600 ${current ? "bg-slate-900 font-semibold text-white" : "bg-stone-100 font-medium text-slate-800 hover:bg-stone-200"} ${line ? "" : `xl:h-auto xl:min-h-11 xl:rounded-xl xl:px-2.5 xl:py-1.5 ${current ? "xl:bg-orange-50 xl:text-orange-800" : "xl:bg-transparent xl:hover:bg-stone-100"}`}`}>
                {name}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
