"use client";

import {useState} from "react";
import Link from "next/link";
import {ChevronRight, Gift, Percent, Plus, Tag} from "lucide-react";
import {ListSkeleton, LoadProblem} from "@/components/admin/catalog/CatalogParts";
import {SALE_STATUS, SALE_STATUSES, SaleStatusBadge} from "@/components/store/promotions/SaleParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {useStoreWording} from "@/hooks/useStoreWording";
import {getStoreSales, lastStoreSales} from "@/services/store/storeSaleClientService";
import {storeSaleStatus} from "@/types/storeSale";
import {saleDatesText, saleNewsText, saleOfferText} from "@/utils/storeSales";

/** The store's sales: what is on, what is coming and what is over. */
export function StoreSalesView() {
  const wording = useStoreWording();
  const {entry} = useStoreWorkspace();
  const writable = entry?.access.role !== "staff" || entry.access.permissions.products === "write";
  const {application: loaded, failed, reload} = useApplicationReview(getStoreSales, lastStoreSales);
  const [filter, setFilter] = useState("all");
  const sales = (loaded?.sales ?? []).map((sale) => ({...sale, status: storeSaleStatus(sale, loaded?.loadedAt)}));
  const shown = filter === "all" ? sales : sales.filter(({status}) => status === filter);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Promotions</h1>
          <p className="mt-1 text-sm text-slate-500">Put your {wording.items} on sale for some days. Your {wording.business} pays for the discount.</p>
        </div>
        {writable && <Link href="/promotions/new" className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-orange-700 ${focusRing}`}><Plus aria-hidden="true" className="h-4 w-4" /> New sale</Link>}
      </header>

      {failed && <LoadProblem message="Your sales didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {sales.length > 0 && (
        <FilterTabs
          label="Filter sales by status"
          tabs={[{value: "all", label: "All", count: sales.length}, ...SALE_STATUSES
            .map((status) => ({...SALE_STATUS[status], value: status, count: sales.filter((sale) => sale.status === status).length}))
            /* Most stores never see this one. */
            .filter(({value, count}) => value !== "stopped" || count > 0)]}
          value={filter}
          onChange={setFilter}
        />
      )}

      {!loaded ? !failed && <ListSkeleton label="Loading your sales" /> : shown.length > 0 ? (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
          {shown.map((sale) => {
            const Icon = sale.type === "bogo" ? Gift : Percent;
            const news = saleNewsText(sale);
            return (
              <li key={sale.id}>
                <Link href={`/promotions/${sale.id}`} className="group flex items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
                  <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center self-start rounded-xl bg-orange-50 text-orange-600"><Icon className="h-5 w-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="min-w-0 break-words text-sm font-semibold text-slate-900">{sale.name}</span>
                      <SaleStatusBadge status={sale.status} />
                    </span>
                    <span className="mt-0.5 block text-sm text-slate-600">{saleOfferText(sale)} on {sale.productIds.length} {sale.productIds.length === 1 ? wording.item : wording.items}</span>
                    <span className="mt-1 block text-xs text-slate-500">{saleDatesText(sale, sale.status)}{news && ` · ${news}`}</span>
                  </span>
                  <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Tag aria-hidden="true" className="h-7 w-7" /></span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">{sales.length ? "Nothing here" : "No sales yet"}</h2>
          <p className="mt-1 text-sm text-slate-500">{sales.length ? "Choose All to see every sale." : `Pick a ready idea, choose your ${wording.items}, and save.`}</p>
        </div>
      )}
    </div>
  );
}
