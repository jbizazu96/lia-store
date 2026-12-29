"use client";

import {useState} from "react";
import Link from "next/link";
import {reviewCardClass} from "@/components/admin/review/ReviewParts";
import {StorePagination} from "@/components/store/StorePagination";
import {StatusBadge} from "@/components/store/orders/StatusBadge";
import type {AdminCustomerDetail} from "@/types/adminWorkspace";
import {adminOrderStatus, formatCents} from "@/utils/adminOrders";
import {listPage} from "@/utils/listPage";
import {displayOrderNumber, formatOrderDateOnly} from "@/utils/orderDisplay";

const PAGE_SIZE = 15;

/** `linked` is off for administrators who can't open orders. */
export function CustomerOrdersCard({orders, linked}: {orders: AdminCustomerDetail["orders"]; linked: boolean}) {
  const [requestedPage, setRequestedPage] = useState(1);
  const current = listPage(orders, requestedPage, PAGE_SIZE);

  return (
    <section aria-labelledby="orders-heading" className={reviewCardClass}>
      <h2 id="orders-heading" className="text-base font-semibold text-slate-900">Orders</h2>
      {orders.length === 0 ? <p className="mt-2 text-sm text-slate-500">No orders yet.</p> : (
        <ul className="mt-2 divide-y divide-slate-100">
          {current.items.map((order) => {
            const row = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-semibold text-slate-900 group-hover:text-orange-700">{displayOrderNumber(order.orderNumber)}</span>
                  <span className="mt-0.5 block break-words text-sm text-slate-500">{order.storeName}{order.createdAt && ` · ${formatOrderDateOnly(new Date(order.createdAt))}`}</span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-1.5">
                  <span className="text-sm font-semibold tabular-nums text-slate-900">{formatCents(order.totalAmount, order.currency)}</span>
                  <StatusBadge status={adminOrderStatus(order.status)} size="sm" />
                </span>
              </>
            );
            return (
              <li key={order.id}>
                {linked
                  ? <Link href={`/admin/orders/${order.id}`} className="group flex items-start gap-4 rounded-lg py-3.5 outline-none focus-visible:ring-2 focus-visible:ring-orange-500">{row}</Link>
                  : <div className="flex items-start gap-4 py-3.5">{row}</div>}
              </li>
            );
          })}
        </ul>
      )}
      {orders.length > PAGE_SIZE && (
        <div className="mt-4">
          <StorePagination label="Order pages" page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={orders.length} hasNext={current.hasNext} disabled={false} onPrevious={() => setRequestedPage(current.page - 1)} onNext={() => setRequestedPage(current.page + 1)} />
        </div>
      )}
    </section>
  );
}
