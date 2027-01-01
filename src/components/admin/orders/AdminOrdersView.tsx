"use client";

import {useCallback, useMemo, useState} from "react";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {Search, SearchX} from "lucide-react";
import {AdminList} from "@/components/admin/list/AdminList";
import {AdminSearchForm, type AdminSearch} from "@/components/admin/list/AdminSearchForm";
import {AdminOrderRow} from "@/components/admin/orders/AdminOrderRow";
import {OrderStops} from "@/components/admin/orders/OrderStops";
import {inputClass} from "@/components/store/StoreFormFields";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {ORDER_STATUS_CONFIG} from "@/config/orderStatus";
import {useAdminAccess} from "@/context/AdminAccessContext";
import {useOrdersUnderWay} from "@/hooks/useOrdersUnderWay";
import {usePagedList} from "@/hooks/usePagedList";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import {ORDER_STEPS} from "@/utils/adminHome";
import {ORDER_ISSUES, ORDER_SEARCH_FIELDS} from "@/utils/adminOrders";

const OTHER_ORDERS = [{value: "all", label: "All orders"}, {value: "completed", label: "Finished"}, {value: "cancelled", label: "Cancelled"}];

/* Kept here so going back from an order keeps the search, without putting names in the address. */
const remembered: {search: AdminSearch | null} = {search: null};

/** Finds paid orders. Nothing loads until there is a search or a filter. */
export function AdminOrdersView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const {home} = useOrdersUnderWay(useAdminAccess().can("overview"));
  const requestedStatus = params.get("status") ?? "";
  const status = requestedStatus === "all" || requestedStatus in ORDER_STATUS_CONFIG ? requestedStatus : "";
  const issue = ORDER_ISSUES.find(({value}) => value === params.get("issue"))?.value ?? "";
  const [search, setSearch] = useState(remembered.search);
  const chosen = search !== null || status !== "" || issue !== "";

  const question = useMemo(() => ({
    ...(search ? {search: search.words, searchBy: search.by} : {}),
    ...(status ? {status} : {}), ...(issue ? {exception: issue} : {}),
  }), [issue, search, status]);
  const fetchOrders = useCallback(async (cursor?: string) => {
    const result = await adminWorkspaceClientService.getOrders({...question, ...(cursor ? {cursor} : {})});
    return {items: result.orders, nextCursor: result.nextCursor};
  }, [question]);
  const lastOrders = useCallback(() => {
    const last = adminWorkspaceClientService.getOrders.last(question);
    return last && {items: last.orders, nextCursor: last.nextCursor};
  }, [question]);
  const list = usePagedList(chosen ? fetchOrders : null, lastOrders);

  /* Filters live in the address, so coming back from an order keeps them. */
  const setFilters = (next: {status?: string; issue?: string}) => {
    const values = Object.entries({status, issue, ...next}).filter(([, value]) => value);
    list.firstPage();
    router.replace(values.length ? `${pathname}?${new URLSearchParams(values)}` : pathname, {scroll: false});
  };

  /* Pressing the chosen one again takes it off. */
  const chooseStatus = (value: string) => setFilters({status: value === status ? "" : value});
  const listTitle = [
    ORDER_STEPS.find((step) => step.status === status)?.label ?? OTHER_ORDERS.find(({value}) => value === status)?.label ?? "Orders",
    issue && ORDER_ISSUES.find(({value}) => value === issue)?.label.toLowerCase(),
    search && `“${search.words}”`,
  ].filter(Boolean).join(" · ");

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Orders</h1>
        <p className="mt-1 text-sm text-slate-600">Press a stop to see its orders, or search for one</p>
      </header>

      <OrderStops orders={home?.orders} value={status} onChange={chooseStatus} />

      <div className="space-y-3">
        <AdminSearchForm
          label="Search orders"
          fields={ORDER_SEARCH_FIELDS}
          value={search}
          busy={list.loading}
          onSearch={(next) => {
            remembered.search = next;
            list.firstPage();
            setSearch(next);
          }}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <FilterTabs label="Other orders" tabs={OTHER_ORDERS} value={status} onChange={chooseStatus} />
          <label className="block shrink-0 sm:w-56">
            <span className="sr-only">Delivery problem</span>
            <select data-admin-read-action value={issue} onChange={(event) => setFilters({issue: event.target.value})} className={inputClass}>
              <option value="">With or without problems</option>
              {ORDER_ISSUES.map(({value, label}) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
      </div>

      {chosen && <h2 className="text-lg font-semibold text-slate-900">{listTitle}</h2>}
      <AdminList
        list={list}
        people="orders"
        rowKey={(order) => order.id}
        empty={chosen
          ? {icon: SearchX, title: "No matching orders", text: "Check the spelling, or choose another way to search, status or problem."}
          : {icon: Search, title: "Find an order", text: "Search by order number, customer, store or driver. Or press a stop above; All orders shows the newest first."}}
      >
        {(order) => <AdminOrderRow order={order} />}
      </AdminList>
    </div>
  );
}
