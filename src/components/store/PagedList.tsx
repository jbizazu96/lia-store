"use client";

import {useRef, useState, type ReactNode} from "react";
import {StorePagination} from "@/components/store/StorePagination";
import {listPage} from "@/utils/listPage";

interface PagedListProps<Item> {
  label: string;
  items: Item[];
  pageSize?: number;
  /** For narrow columns. */
  stacked?: boolean;
  children: (pageItems: Item[]) => ReactNode;
}

/** Splits an already loaded list into pages. Short lists show no page buttons. */
export function PagedList<Item>({label, items, pageSize = 10, stacked, children}: PagedListProps<Item>) {
  const [requestedPage, setRequestedPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);
  const current = listPage(items, requestedPage, pageSize);

  const changePage = (page: number) => {
    setRequestedPage(page);
    window.requestAnimationFrame(() => {
      /* Only move when the start of the list is out of sight. */
      if ((topRef.current?.getBoundingClientRect().top ?? 0) < 0) topRef.current?.scrollIntoView({block: "start"});
    });
  };

  return (
    <div ref={topRef} className="scroll-mt-20 md:scroll-mt-8 space-y-5">
      {children(current.items)}
      {items.length > pageSize && (
        <StorePagination
          label={label}
          page={current.page}
          pageSize={pageSize}
          stacked={stacked}
          visibleCount={current.items.length}
          totalCount={items.length}
          hasNext={current.hasNext}
          disabled={false}
          onPrevious={() => changePage(current.page - 1)}
          onNext={() => changePage(current.page + 1)}
        />
      )}
    </div>
  );
}
