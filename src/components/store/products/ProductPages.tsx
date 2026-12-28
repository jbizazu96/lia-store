"use client";

import {useEffect, useRef, type ReactNode} from "react";
import {StorePagination} from "@/components/store/StorePagination";
import {STORE_PRODUCTS_PAGE_SIZE, type useStoreProducts} from "@/hooks/useStoreProducts";
import {productGridClass} from "./ProductSkeleton";

interface ProductPagesProps {
  list: ReturnType<typeof useStoreProducts>;
  children: ReactNode;
}

/** The product grid with its page buttons. */
export function ProductPages({list, children}: ProductPagesProps) {
  const {products, page, hasNext, filteredCount, switching, changingPage, pageError, goToPage} = list;
  const topRef = useRef<HTMLDivElement>(null);
  const shownPage = useRef(page);
  const busy = switching || changingPage;

  /* Start each new page from its first product. */
  useEffect(() => {
    if (shownPage.current === page) return;
    shownPage.current = page;
    topRef.current?.scrollIntoView({block: "start"});
  }, [page]);

  return (
    <div ref={topRef} aria-busy={busy} className="scroll-mt-20 md:scroll-mt-8 space-y-5">
      <div className={`${productGridClass} transition-opacity ${busy ? "opacity-50" : ""}`}>{children}</div>
      {pageError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800">That page could not be loaded. Please try again.</p>}
      {(page > 1 || hasNext) && (
        <StorePagination
          label="Product pages"
          page={page}
          pageSize={STORE_PRODUCTS_PAGE_SIZE}
          visibleCount={products.length}
          totalCount={filteredCount}
          hasNext={hasNext}
          disabled={busy}
          onPrevious={() => goToPage(page - 1)}
          onNext={() => goToPage(page + 1)}
        />
      )}
    </div>
  );
}
