"use client";

import {StorePagination} from "@/components/store/StorePagination";
import {focusRing} from "@/components/store/StoreFormFields";
import {useCursorPages} from "@/hooks/useCursorPages";
import {useStoreWording} from "@/hooks/useStoreWording";
import {productService} from "@/services/product/productService";

const PAGE_SIZE = 10;

async function fetchActivity(cursor?: string) {
  /* One extra entry reveals whether another page exists. */
  const entries = await productService.getStoreInventoryAudit(PAGE_SIZE + 1, cursor);
  const items = entries.slice(0, PAGE_SIZE);
  return {items, nextCursor: entries.length > PAGE_SIZE ? items[items.length - 1].id : null};
}

/** Every price, stock and product change, newest first. */
export function InventoryActivity() {
  const wording = useStoreWording();
  const {items, page, hasNext, loading, failedPage, loadPage} = useCursorPages(fetchActivity);

  if (items.length === 0) return null;

  return (
    <details className="rounded-2xl border border-slate-200/80 bg-white">
      <summary className={`cursor-pointer rounded-2xl px-5 py-4 text-sm font-semibold text-slate-900 ${focusRing}`}>Recent {wording.inventory} activity</summary>
      <div className="border-t border-slate-100 px-5 pb-5">
        <ul aria-busy={loading} className={`divide-y divide-slate-100 transition-opacity ${loading ? "opacity-50" : ""}`}>
          {items.map((entry) => (
            <li key={entry.id} className="flex flex-col justify-between gap-x-4 gap-y-0.5 py-3 text-sm sm:flex-row">
              <span className="min-w-0 text-slate-700 sm:truncate">{entry.productName} · {entry.action.replaceAll("_", " ")}</span>
              <time className="shrink-0 text-slate-500">{entry.createdAt ? new Date(entry.createdAt).toLocaleString() : "Pending"}</time>
            </li>
          ))}
        </ul>
        {failedPage !== null && <p role="alert" className="pb-3 text-sm font-medium text-red-700">That page could not be loaded. Please try again.</p>}
        {(page > 1 || hasNext) && (
          <StorePagination
            label="Activity pages"
            page={page}
            pageSize={PAGE_SIZE}
            visibleCount={items.length}
            totalCount={hasNext ? null : (page - 1) * PAGE_SIZE + items.length}
            hasNext={hasNext}
            disabled={loading}
            onPrevious={() => void loadPage(page - 1)}
            onNext={() => void loadPage(page + 1)}
          />
        )}
      </div>
    </details>
  );
}
