"use client";

import {useRef, useState, type ReactNode} from "react";
import {StorePagination} from "@/components/store/StorePagination";
import {listPage} from "@/utils/listPage";

const PAGE_SIZE = 15;

interface ReportListProps<Item> {
  title: string;
  note: string;
  empty: string;
  items: Item[];
  itemKey: (item: Item) => string;
  children: (item: Item) => ReactNode;
}

/** A titled card with 15 rows per page. */
export function ReportList<Item>({title, note, empty, items, itemKey, children}: ReportListProps<Item>) {
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLElement>(null);
  const current = listPage(items, requestedPage, PAGE_SIZE);
  const goToPage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <section ref={topRef} className="min-w-0 scroll-mt-20 space-y-4 md:scroll-mt-20">
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
        <div className="p-5 pb-4 sm:px-6">
          <h2 className="text-base font-semibold text-slate-900">{title}</h2>
          <p className="mt-0.5 text-sm text-slate-500">{note}</p>
        </div>
        {items.length === 0
          ? <p className="border-t border-slate-100 px-5 py-10 text-center text-sm text-slate-500 sm:px-6">{empty}</p>
          : <ul className="divide-y divide-slate-100 border-t border-slate-100">{current.items.map((item) => <li key={itemKey(item)} className="flex items-start justify-between gap-4 px-5 py-3.5 sm:px-6">{children(item)}</li>)}</ul>}
      </div>
      {items.length > PAGE_SIZE && (
        <StorePagination label={`${title} pages`} page={current.page} pageSize={PAGE_SIZE} visibleCount={current.items.length} totalCount={items.length} hasNext={current.hasNext} disabled={false} stacked onPrevious={() => goToPage(current.page - 1)} onNext={() => goToPage(current.page + 1)} />
      )}
    </section>
  );
}
