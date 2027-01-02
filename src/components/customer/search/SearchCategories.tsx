"use client";

import {useMemo} from "react";
import Image from "next/image";
import Link from "next/link";
import {useHomeStores} from "@/hooks/useHomeStores";
import {useStoreCatalogs} from "@/hooks/useStoreCatalogs";
import {homeCategories, isNamedAll} from "../../../../shared/store/storeCatalog";

/** What the stores sell, as tiles with the pictures chosen in the admin. */
export function SearchCategories() {
  const {ready, known, withoutAddress, problem, near, far} = useHomeStores();
  /* The same stores as on Home, so the same categories. */
  const settled = known || withoutAddress || Boolean(problem);
  const catalogs = useStoreCatalogs(useMemo(() => settled ? [...near, ...far] : [], [settled, near, far]));
  const categories = useMemo(() => homeCategories(catalogs).filter((category) => !isNamedAll(category)), [catalogs]);
  const loading = !ready || !settled || (categories.length === 0 && near.length + far.length > 0);
  if (!loading && categories.length === 0) return null;

  return (
    <section>
      <h2 className="text-xl font-bold tracking-tight md:text-2xl">Shop by category</h2>
      <ul className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
        {loading ? Array.from({length: 8}, (_, index) => <li key={index} className="h-[76px] animate-pulse rounded-2xl bg-stone-100" />) : categories.map(({id, name, stores}) => {
          const icon = stores.find(({category}) => category.iconUrl)?.category.iconUrl;
          return (
            <li key={id}>
              <Link href={`/home?category=${encodeURIComponent(id)}`} className="flex h-[76px] items-center gap-3 rounded-2xl bg-stone-100 px-3.5 text-[15px] font-semibold leading-5 text-slate-900 outline-none transition hover:bg-stone-200 focus-visible:ring-2 focus-visible:ring-orange-600">
                {icon && <Image src={icon} alt="" width={44} height={44} className="h-11 w-11 shrink-0 object-contain" />}
                <span className="line-clamp-2 min-w-0">{name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
