"use client";

import {useCallback, useMemo, useRef, useState} from "react";
import Link from "next/link";
import {usePathname, useRouter, useSearchParams} from "next/navigation";
import {ChevronRight, Search, SearchX, Users} from "lucide-react";
import {CUSTOMER_STATUS, CustomerAvatar, CustomerStatusBadge} from "@/components/admin/customers/CustomerParts";
import {AdminList} from "@/components/admin/list/AdminList";
import {AdminSearchForm, type AdminSearch} from "@/components/admin/list/AdminSearchForm";
import {FilterTabs} from "@/components/workspace/FilterTabs";
import {usePagedList} from "@/hooks/usePagedList";
import {adminWorkspaceClientService} from "@/services/admin/adminWorkspaceClientService";
import type {AdminCustomerListItem} from "@/types/adminWorkspace";
import {formatOrderDateOnly} from "@/utils/orderDisplay";

const TABS = [
  {value: "all" as const, label: "All"},
  {...CUSTOMER_STATUS.active, value: "active" as const},
  {...CUSTOMER_STATUS.suspended, value: "suspended" as const},
];

/* Kept here so going back from a customer keeps the search, without putting names or emails in the address. */
const remembered: {search: AdminSearch | null} = {search: null};

function CustomerRow({customer, href}: {customer: AdminCustomerListItem; href: string}) {
  return (
    <Link href={href} className="group flex items-center gap-3 px-4 py-4 outline-none transition-colors hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-orange-500 sm:gap-4 sm:px-5">
      <CustomerAvatar name={customer.name} imageUrl={customer.profileImageUrl} />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 break-words text-sm font-semibold text-slate-900">{customer.name}</span>
          {customer.accountStatus === "suspended" && <CustomerStatusBadge status="suspended" />}
        </span>
        <span className="mt-0.5 block break-words text-sm text-slate-600">{[customer.email, customer.phone].filter(Boolean).join(" · ") || "No contact details"}</span>
        {customer.createdAt && <span className="mt-1 block text-xs text-slate-500">Joined {formatOrderDateOnly(new Date(customer.createdAt))}</span>}
      </span>
      <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-500" />
    </Link>
  );
}

/** Finds customers. Nothing loads until there is a search or a status. */
export function AdminCustomersView() {
  const router = useRouter();
  const pathname = usePathname();
  const requestedStatus = useSearchParams().get("status");
  const status = TABS.find(({value}) => value === requestedStatus)?.value ?? "";
  const [search, setSearch] = useState(remembered.search);
  const seen = useRef(new Set<string>());

  const question = useMemo(() => ({status: status || "all" as const, ...(search ? {search: search.words} : {})}), [search, status]);
  const toBatch = useCallback((result: {customers: AdminCustomerListItem[]; nextCursor: string | null}, cursor?: string) => {
    /* Keep looking can find someone who is already listed. */
    if (!cursor) seen.current = new Set();
    const items = result.customers.filter(({id}) => !seen.current.has(id));
    items.forEach(({id}) => seen.current.add(id));
    return {items, nextCursor: result.nextCursor};
  }, []);
  const fetchCustomers = useCallback(async (cursor?: string) => toBatch(await adminWorkspaceClientService.getCustomers({...question, ...(cursor ? {cursor} : {})}), cursor), [question, toBatch]);
  const lastCustomers = useCallback(() => {
    const last = adminWorkspaceClientService.getCustomers.last(question);
    return last && toBatch(last);
  }, [question, toBatch]);
  const list = usePagedList(search || status ? fetchCustomers : null, lastCustomers);

  const setStatus = (next: string) => {
    list.firstPage();
    router.replace(next === status ? pathname : `${pathname}?status=${next}`, {scroll: false});
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Customers</h1>
        <p className="mt-1 text-sm text-slate-500">Search for a customer, or choose a status</p>
      </header>

      <div className="space-y-3">
        <AdminSearchForm
          label="Search customers"
          placeholder="Name, email or phone"
          value={search}
          busy={list.loading}
          onSearch={(next) => {
            remembered.search = next;
            list.firstPage();
            setSearch(next);
          }}
        />
        <FilterTabs label="Filter customers by status" tabs={TABS} value={status} onChange={setStatus} />
      </div>

      <AdminList
        list={list}
        people="customers"
        rowKey={(customer) => customer.id}
        empty={search
          ? {icon: SearchX, title: "No matching customers", text: "Try another name, email or phone number."}
          : status
            ? {icon: Users, title: status === "suspended" ? "No suspended customers" : "No customers yet", text: status === "suspended" ? "Every account is active." : "New accounts will show up here."}
            : {icon: Search, title: "Find a customer", text: "Search by name, email or phone number. Or choose All to see the newest customers first."}}
      >
        {(customer) => <CustomerRow customer={customer} href={`${pathname}/${customer.id}${status ? `?from=${status}` : ""}`} />}
      </AdminList>
    </div>
  );
}
