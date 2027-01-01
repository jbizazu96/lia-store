"use client";

import {useCallback, useState} from "react";
import {useSearchParams} from "next/navigation";
import {LoaderCircle, Tag} from "lucide-react";
import {BackLink} from "@/components/admin/BackLink";
import {AdminList} from "@/components/admin/list/AdminList";
import {AdminSearchForm, type AdminSearch} from "@/components/admin/list/AdminSearchForm";
import {OrangeTop} from "@/components/admin/OrangeTop";
import {requestCardClass} from "@/components/admin/requests/RequestParts";
import {SALE_STATUS, SALE_STATUSES, SaleStatusBadge} from "@/components/store/promotions/SaleParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {usePagedList} from "@/hooks/usePagedList";
import {getAdminStoreSales, setAdminStoreSale} from "@/services/store/storeSaleClientService";
import {storeSaleStatus, type AdminStoreSale} from "@/types/storeSale";
import {formatProductName} from "@/utils/productDisplay";
import {saleDatesText, saleNewsText, saleOfferText} from "@/utils/storeSales";

/** Every store's sales. Stores start them without asking; an administrator can turn one off. */
export function AdminStoreSalesView() {
  const opened = useSearchParams().get("sale");
  const writable = useAdminAccess().canWrite("promotions");
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState<AdminSearch | null>(null);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const list = usePagedList(useCallback(async (cursor?: string) => {
    const result = await getAdminStoreSales({
      ...(filter === "all" ? {} : {status: filter}), ...(search ? {search: search.words} : {}),
      ...(opened && filter === "all" && !search ? {saleId: opened} : {}), ...(cursor ? {cursor} : {}),
    });
    const now = Date.now();
    return {items: result.sales.map((sale) => ({...sale, status: storeSaleStatus(sale, now)})), nextCursor: result.nextCursor};
  }, [filter, opened, search]));

  const change = async (sale: AdminStoreSale, on: boolean) => {
    const agreed = await confirm(on
      ? {title: "Allow this sale again?", message: `“${sale.name}” follows its dates again, and ${sale.storeName} gets a notification.`, confirmLabel: "Allow it", cancelLabel: "Not now"}
      : {title: "Turn this sale off?", message: `The usual prices come back right away. ${sale.storeName} gets a notification and can’t turn this sale on again.`, confirmLabel: "Turn off", cancelLabel: "Keep it", destructive: true});
    if (!agreed) return;
    setBusy(sale.id);
    setError("");
    try {
      await setAdminStoreSale(sale.id, on);
      const stoppedAt = on ? null : new Date().toISOString();
      list.setItems((all) => all.map((item) => item.id === sale.id ? {...item, stoppedAt, status: storeSaleStatus({...item, stoppedAt})} : item));
      showSuccess(on ? "The sale is allowed again." : "The sale is off.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "This could not be saved. Please try again.");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <BackLink href="/promotions" label="Home promotions" />
      <OrangeTop label="Store sales" title="What stores put on sale" text="Stores choose their own products and pay for the discount. You get a notification for each new sale." />

      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">{error}</p>}
      <section aria-label="Find a sale" className={`space-y-4 p-4 sm:p-5 ${requestCardClass}`}>
        <AdminSearchForm label="Search sales" placeholder="Store or sale" value={search} busy={list.loading} onSearch={(next) => { list.firstPage(); setSearch(next); }} />
        <FilterTabs
          label="Filter sales by status"
          tabs={[{value: "all", label: "All"}, ...SALE_STATUSES.map((status) => ({...SALE_STATUS[status], value: status}))]}
          value={filter}
          onChange={(value) => { list.firstPage(); setFilter(value); }}
        />
      </section>

      <AdminList
        list={list}
        people="sales"
        rowKey={(sale) => sale.id}
        empty={search || filter !== "all"
          ? {icon: Tag, title: "Nothing here", text: "Choose All or change your search."}
          : {icon: Tag, title: "No store has a sale yet", text: "You get a notification when the first one starts."}}
      >
        {(sale) => {
          const more = sale.productIds.length - sale.productNames.length;
          const news = saleNewsText(sale);
          return (
            <div className={`flex flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:gap-5 sm:px-5 ${sale.id === opened ? "bg-orange-50/70" : ""}`}>
              <p className={`shrink-0 rounded-2xl px-3 py-2.5 text-lg font-extrabold leading-6 sm:flex sm:h-20 sm:w-28 sm:items-center sm:justify-center sm:text-center ${sale.status === "live" ? "bg-orange-50 text-orange-700" : "bg-slate-100 text-slate-600"}`}>{saleOfferText(sale)}</p>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="min-w-0 break-words font-semibold text-slate-900">{sale.storeName}</span>
                  <SaleStatusBadge status={sale.status} />
                </p>
                <p className="mt-0.5 text-sm text-slate-700">{sale.name}: {sale.productNames.map(formatProductName).join(", ")}{more > 0 && ` and ${more} more`}</p>
                <p className="mt-1 text-sm text-slate-600">{saleDatesText(sale, sale.status)}{news && ` · ${news}`}</p>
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
            </div>
          );
        }}
      </AdminList>
    </div>
  );
}
