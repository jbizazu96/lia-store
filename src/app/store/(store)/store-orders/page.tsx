"use client";
import {useStoreWording} from "@/hooks/useStoreWording";

/*
|--------------------------------------------------------------------------
| Store Orders Page
|--------------------------------------------------------------------------
|
| Displays the signed-in store owner's orders.
|
| Data loading, authentication, store resolution, synchronization, and the
| real-time Firestore listener are handled by useStoreOrders.
|
| This page handles only:
| - Searching
| - Status filtering
| - Statistics
| - Rendering
|
*/

import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  useRouter,
  useSearchParams,
} from "next/navigation";

import {
  STORE_ORDERS_PAGE_SIZE,
  useStoreOrders,
} from "@/hooks/useStoreOrders";

import {
  BrandedLoader,
} from "@/components/ui/BrandedLoader";
import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";

import {
  EmptyOrders,
} from "@/components/store/orders/EmptyOrders";

import {
  OrderCard,
} from "@/components/store/orders/OrderCard";

import {StorePagination} from "@/components/store/StorePagination";
import {
  OrderFilters,
} from "@/components/store/orders/OrderFilters";

import {OrderStatusTabs} from "@/components/store/orders/OrderStatusTabs";
import {useDebouncedValue} from "@/hooks/useDebouncedValue";

/*
|--------------------------------------------------------------------------
| Page Component
|--------------------------------------------------------------------------
*/

export default function StoreOrdersPage() {
  const wording = useStoreWording();
  const {entry} = useStoreWorkspace();
  const staffUser = entry?.access.role === "staff";
  const readOnly = staffUser && entry.access.permissions.orders === "read";
  const router = useRouter();

  const searchParams =
    useSearchParams();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(searchParams.get("status") ?? "all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const deferredSearchValue = useDebouncedValue(searchQuery.trim());
  const deferredSearch = deferredSearchValue.length >= 2 ? deferredSearchValue : "";
  const hasFilters = Boolean(deferredSearch || fromDate || toDate) || statusFilter !== "all";
  const from = fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : "";
  const to = toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : "";

  /*
  |--------------------------------------------------------------------------
  | Store Orders Hook
  |--------------------------------------------------------------------------
  */

  const {
    orders,
    stats,
    loading,
    refreshing,
    error,
    isAuthenticated,
    needsStoreSetup,
    page,
    hasNext,
    goToNextPage,
    goToPreviousPage,
    loadAllOrders,
    refreshOrders,
  } = useStoreOrders({status: statusFilter, search: deferredSearch, from, to});
  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setFromDate("");
    setToDate("");
  };
  const listRef = useRef<HTMLDivElement>(null);
  const shownPage = useRef(page);
  const [exporting, setExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState("");

  /* Start each new page from its first order. */
  useEffect(() => {
    if (shownPage.current === page) return;
    shownPage.current = page;
    listRef.current?.scrollIntoView({block: "start"});
  }, [page]);

  const statusTotals: Record<string, number> = {
    all: stats.total,
    pending: stats.pending,
    accepted: stats.accepted,
    preparing: stats.preparing,
    ready_for_pickup: stats.readyForPickup,
    out_for_delivery: stats.outForDelivery,
    completed: stats.completed,
    cancelled: stats.cancelled,
  };
  const totalCount = deferredSearch || fromDate || toDate ? null : statusTotals[statusFilter] ?? null;

  const exportOrders = async () => {
    setExporting(true);
    setExportMessage("");
    try {
      const result = await loadAllOrders();
      downloadOrders(result.orders);
      if (!result.complete) {
        setExportMessage(`Only the newest ${result.orders.length.toLocaleString("en-US")} orders were exported. Choose dates to export older ones.`);
      }
    } catch (exportError) {
      console.error("Error exporting store orders:", exportError);
      setExportMessage("Orders could not be exported. Please try again.");
    } finally {
      setExporting(false);
    }
  };
  const downloadOrders = (ordersToExport: typeof orders) => {
    const quote = (value: unknown) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const rows = ordersToExport.map((order) => [
      order.orderNumber,
      order.payment?.paidAt?.toISOString() ?? order.createdAt.toISOString(),
      order.customer.name,
      order.status,
      order.items.reduce((sum, item) => sum + Math.max(0, item.quantity || 0), 0),
      order.storeFinancials?.grossStoreAmount ?? order.pricing.subtotal + order.pricing.tax,
      order.storeFinancials?.liaCommission ?? "",
      order.storeFinancials?.storeRefundReversal ?? 0,
      order.storeFinancials?.netStoreEarning ?? "",
      order.storeFinancials?.settlementStatus ?? "not_created",
      order.storeFinancials?.transferStatus ?? "not_created",
    ]);
    const csv = [["Order", "Paid at", "Customer", "Status", "Units", `Gross ${wording.business} amount`, "LIA commission", "Refund adjustment", `Net ${wording.business} earning`, "Settlement", "Transfer"], ...rows]
      .map((row) => row.map(quote).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], {type: "text/csv;charset=utf-8"}));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `store-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  /*
  |--------------------------------------------------------------------------
  | Authentication Redirect
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    if (loading) {
      return;
    }

    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }

    if (needsStoreSetup) {
      router.replace("/store/onboarding/owner");
    }
  }, [
    loading,
    isAuthenticated,
    needsStoreSetup,
    router,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Loading State
  |--------------------------------------------------------------------------
  */

  if (loading) {
    return (
      <BrandedLoader
        message="Loading Orders"
      />
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Redirect State
  |--------------------------------------------------------------------------
  */

  if (
    !isAuthenticated ||
    needsStoreSetup
  ) {
    return null;
  }

  /*
  |--------------------------------------------------------------------------
  | Error State
  |--------------------------------------------------------------------------
  */

  if (error) {
    return (
      <div className="rounded-2xl border border-gray-100 bg-white p-12 text-center">
        <p className="text-lg text-gray-500">
          {error}
        </p>

        <button
          type="button"
          onClick={() => void refreshOrders()}
          className="mt-4 rounded-xl bg-orange-500 px-6 py-2 font-semibold text-white transition hover:bg-orange-600"
        >
          Try Again
        </button>
      </div>
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Page
  |--------------------------------------------------------------------------
  */

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">Orders</h1>
        <p className="mt-1 text-sm text-slate-500">
          {stats.pending > 0
            ? `${stats.pending.toLocaleString("en-US")} new order${stats.pending === 1 ? "" : "s"} waiting to be accepted`
            : "No new orders to accept"}
        </p>
      </header>

      {readOnly && (
        <p className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-sm text-orange-900">
          You can view orders but not change them. Ask the {wording.business} owner for permission to manage orders.
        </p>
      )}

      <OrderStatusTabs counts={stats} value={statusFilter} onChange={setStatusFilter} />

      <OrderFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onClearFilters={clearFilters}
        hasFilters={hasFilters}
        fromDate={fromDate}
        toDate={toDate}
        onFromDateChange={setFromDate}
        onToDateChange={setToDate}
        onExport={() => void exportOrders()}
        exporting={exporting}
        exportDisabled={orders.length === 0}
      />

      {exportMessage && <p role="status" className="text-sm text-slate-700">{exportMessage}</p>}

      <div ref={listRef} aria-busy={refreshing} className={`scroll-mt-20 md:scroll-mt-8 space-y-4 transition-opacity ${refreshing ? "opacity-50" : ""}`}>
        {orders.length === 0 ? (
          <EmptyOrders business={wording.business} onClearFilters={hasFilters ? clearFilters : undefined} />
        ) : (
          <>
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
              {orders.map((order) => (
                <li key={order.id}>
                  <OrderCard order={order} wording={wording} hideFinancials={staffUser} canManage={!readOnly} />
                </li>
              ))}
            </ul>
            <StorePagination
              label="Order pages"
              page={page}
              pageSize={STORE_ORDERS_PAGE_SIZE}
              visibleCount={orders.length}
              totalCount={totalCount}
              hasNext={hasNext}
              disabled={refreshing}
              onPrevious={goToPreviousPage}
              onNext={goToNextPage}
            />
          </>
        )}
      </div>
    </div>
  );
}
