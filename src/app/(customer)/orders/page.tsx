"use client";

import {useRef, useState, type ReactNode} from "react";
import Link from "next/link";
import {PackageOpen} from "lucide-react";
import {Problem} from "@/components/customer/orders/HelpDialog";
import {ActiveOrder, PastOrder} from "@/components/customer/orders/OrderCards";
import {mainButton} from "@/components/customer/ui/Dialog";
import {StorePagination} from "@/components/store/StorePagination";
import {useCustomerOrderHistory} from "@/hooks/useCustomerOrderHistory";
import type {Order} from "@/types/order";
import {listPage} from "@/utils/listPage";
import {isOrderActive} from "../../../../shared/order/customerOrder";

const PAGE_SIZE = 10;

function Message({title, text, children}: {title: string; text: string; children: ReactNode}) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-stone-100"><PackageOpen className="h-7 w-7" aria-hidden="true" /></span>
      <h2 className="mt-5 text-2xl font-bold tracking-tight">{title}</h2>
      <p className="mb-6 mt-2 max-w-sm text-[15px] leading-6 text-slate-600">{text}</p>
      {children}
    </div>
  );
}

interface PastOrdersProps {
  orders: Order[];
  /* The server has older ones. */
  hasMore: boolean;
  loading: boolean;
  onMore: () => Promise<boolean>;
}

function PastOrders({orders, hasMore, loading, onMore}: PastOrdersProps) {
  const top = useRef<HTMLElement>(null);
  const [asked, setAsked] = useState(1);
  const [failed, setFailed] = useState(false);
  const {items, page, hasNext} = listPage(orders, asked, PAGE_SIZE);

  const show = async (next: number) => {
    setFailed(false);
    if (next * PAGE_SIZE > orders.length && hasMore && !await onMore() && (next - 1) * PAGE_SIZE >= orders.length) {
      setFailed(true);
      return;
    }
    setAsked(next);
    top.current?.scrollIntoView({block: "start"});
  };

  return (
    <section ref={top} aria-labelledby="past-orders" className="scroll-mt-24">
      <h2 id="past-orders" className="text-xl font-bold tracking-tight md:text-2xl">Past orders</h2>
      <ul className="mt-3 space-y-3">{items.map((order) => <PastOrder key={order.id} order={order} />)}</ul>
      {failed && <Problem>Your older orders didn&apos;t load. Please try again.</Problem>}
      {(page > 1 || hasNext || hasMore) && <div className="mt-5"><StorePagination label="Pages of orders" page={page} pageSize={PAGE_SIZE} visibleCount={items.length} totalCount={hasMore ? null : orders.length} hasNext={hasNext || hasMore} disabled={loading} onPrevious={() => void show(page - 1)} onNext={() => void show(page + 1)} /></div>}
    </section>
  );
}

export default function OrdersPage() {
  const {orders, loading, loadingMore, hasMore, loadMore, error, retry} = useCustomerOrderHistory();
  const active = orders.filter(isOrderActive);
  const past = orders.filter((order) => !isOrderActive(order));

  return (
    <div className="mx-auto max-w-[960px] px-4 pb-10 pt-5 md:px-8 md:pb-16 md:pt-8">
      <h1 className="text-2xl font-bold tracking-tight md:text-[32px] md:leading-10">Your orders</h1>
      {loading ? (
        <div role="status" aria-label="Loading your orders" className="mt-6 space-y-3">{[64, 28, 28].map((height, index) => <div key={index} style={{height: height * 4}} className="animate-pulse rounded-2xl bg-stone-100 motion-reduce:animate-none" />)}</div>
      ) : error ? (
        <Message title="Your orders didn't load" text="Check your internet and try again."><button type="button" onClick={retry} className={mainButton}>Try again</button></Message>
      ) : orders.length === 0 ? (
        <Message title="No orders yet" text="Your orders will show here, with where they are."><Link href="/home" className={mainButton}>See the stores</Link></Message>
      ) : (
        <div className="mt-5 space-y-9">
          {active.length > 0 && (
            <section aria-labelledby="orders-under-way">
              <h2 id="orders-under-way" className="text-xl font-bold tracking-tight md:text-2xl">In progress</h2>
              <ul className="mt-3 space-y-4">{active.map((order) => <ActiveOrder key={order.id} order={order} />)}</ul>
            </section>
          )}
          {(past.length > 0 || hasMore) && <PastOrders orders={past} hasMore={hasMore} loading={loadingMore} onMore={loadMore} />}
        </div>
      )}
    </div>
  );
}
