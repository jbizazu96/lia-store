"use client";

import {useRef, useState} from "react";
import Link from "next/link";
import {useSearchParams} from "next/navigation";
import {ArrowLeft, LoaderCircle, Tag} from "lucide-react";
import {ListSkeleton, LoadProblem, SearchBox} from "@/components/admin/catalog/CatalogParts";
import {SALE_STATUS, SALE_STATUSES, SaleStatusBadge} from "@/components/store/promotions/SaleParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {getAdminStoreSales, setAdminStoreSale} from "@/services/store/storeSaleClientService";
import {storeSaleStatus, type AdminStoreSale} from "@/types/storeSale";
import {listPage} from "@/utils/listPage";
import {formatProductName} from "@/utils/productDisplay";
import {saleDatesText, saleNewsText, saleOfferText} from "@/utils/storeSales";

const PAGE_SIZE = 15;

/** Every store's sales. Stores start them without asking; an administrator can turn one off. */
export function AdminStoreSalesView() {
  const opened = useSearchParams().get("sale");
  const writable = useAdminAccess().canWrite("promotions");
  const {confirm} = useConfirmation();
  const {application: loaded, failed, busy, error, reload, run} = useApplicationReview(getAdminStoreSales);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);
  const words = search.trim().toLowerCase();
  /* The sale of the notification that was opened comes first. */
  const sales = (loaded?.sales ?? [])
    .map((sale) => ({...sale, status: storeSaleStatus(sale, loaded?.loadedAt)}))
    .sort((first, second) => Number(second.id === opened) - Number(first.id === opened));
  const shown = sales.filter((sale) => (filter === "all" || sale.status === filter) && `${sale.storeName} ${sale.name}`.toLowerCase().includes(words));
  const current = listPage(shown, requestedPage, PAGE_SIZE);
  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  const change = async (sale: AdminStoreSale, on: boolean) => {
    const agreed = await confirm(on
      ? {title: "Allow this sale again?", message: `“${sale.name}” follows its dates again, and ${sale.storeName} gets a notification.`, confirmLabel: "Allow it", cancelLabel: "Not now"}
      : {title: "Turn this sale off?", message: `The usual prices come back right away. ${sale.storeName} gets a notification and can’t turn this sale on again.`, confirmLabel: "Turn off", cancelLabel: "Keep it", destructive: true});
    if (agreed) await run(sale.id, () => setAdminStoreSale(sale.id, on), on ? "The sale is allowed again." : "The sale is off.");
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Link href="/admin/promotions" className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Home promotions
      </Link>
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Store sales</h1>
        <p className="mt-1 text-sm text-slate-500">Stores put their own products on sale and pay for the discount. You get a notification for each one.</p>
      </header>

      {failed && <LoadProblem message="The sales didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      {sales.length > 0 && (
        <>
          <SearchBox label="Search sales" placeholder="Search by store or sale" value={search} onChange={(value) => { setSearch(value); setRequestedPage(1); }} />
          <FilterTabs
            label="Filter sales by status"
            tabs={[{value: "all", label: "All", count: sales.length}, ...SALE_STATUSES.map((status) => ({...SALE_STATUS[status], value: status, count: sales.filter((sale) => sale.status === status).length}))]}
            value={filter}
            onChange={(value) => { setFilter(value); setRequestedPage(1); }}
          />
        </>
      )}

      <div ref={topRef} className="scroll-mt-20 space-y-5 md:scroll-mt-8">
        {!loaded ? !failed && <ListSkeleton label="Loading sales" /> : current.items.length > 0 ? (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
            {current.items.map((sale) => {
              const more = sale.productIds.length - sale.productNames.length;
              const news = saleNewsText(sale);
              return (
                <li key={sale.id} className={`flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-5 ${sale.id === opened ? "bg-orange-50/70" : ""}`}>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-600">{sale.storeName}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="min-w-0 break-words text-sm font-semibold text-slate-900">{sale.name}</span>
                      <SaleStatusBadge status={sale.status} />
                    </p>
                    <p className="mt-1 text-sm text-slate-700">{saleOfferText(sale)} on {sale.productNames.map(formatProductName).join(", ")}{more > 0 && ` and ${more} more`}</p>
                    <p className="mt-1 text-xs text-slate-500">{saleDatesText(sale, sale.status)}{news && ` · ${news}`}</p>
                  </div>
                  {writable && sale.status !== "ended" && (
                    <button
                      type="button"
                      disabled={busy !== ""}
                      onClick={() => void change(sale, sale.status === "stopped")}
                      aria-label={`${sale.status === "stopped" ? "Allow again" : "Turn off"}: ${sale.name}, ${sale.storeName}`}
                      className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${focusRing} ${sale.status === "stopped" ? "border-slate-200 text-slate-800 hover:bg-slate-50" : "border-red-200 text-red-700 hover:bg-red-50"}`}
                    >
                      {busy === sale.id && <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />} {sale.status === "stopped" ? "Allow again" : "Turn off"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Tag aria-hidden="true" className="h-7 w-7" /></span>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">{sales.length ? "Nothing here" : "No store has a sale yet"}</h2>
            <p className="mt-1 text-sm text-slate-500">{sales.length ? "Choose All or change your search." : "You get a notification when the first one starts."}</p>
          </div>
        )}
        {shown.length > PAGE_SIZE && (
          <StorePagination label="Sale pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={shown.length} hasNext={current.hasNext} disabled={busy !== ""} onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />
        )}
      </div>
    </div>
  );
}
