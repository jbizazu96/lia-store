import {Fragment, useRef, type ReactNode} from "react";
import type {LucideIcon} from "lucide-react";
import {focusRing} from "@/components/store/StoreFormFields";
import {StorePagination} from "@/components/store/StorePagination";
import {PAGE_SIZE, type usePagedList} from "@/hooks/usePagedList";

const buttonClass = `inline-flex h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50 ${focusRing}`;

interface AdminListProps<Item> {
  list: ReturnType<typeof usePagedList<Item>>;
  /** What the rows are, such as "orders". */
  people: string;
  /** What to show when nothing is listed. */
  empty: {icon: LucideIcon; title: string; text: string};
  children: (item: Item) => ReactNode;
  rowKey: (item: Item) => string;
  /** Names the part of the list a row belongs to. Rows of one part must follow each other. */
  heading?: (item: Item) => string;
  /** Cards beside each other instead of rows. */
  cards?: boolean;
}

/** The rows of one page with Previous and Next, and what to show while loading, empty or failed. */
export function AdminList<Item>({list, people, empty, children, rowKey, heading, cards = false}: AdminListProps<Item>) {
  const {rows, page, loading, failed, hasNext, short} = list;
  const Icon = empty.icon;
  const topRef = useRef<HTMLDivElement>(null);
  const goToPage = async (next: number) => {
    if (await list.goToPage(next)) window.requestAnimationFrame(() => topRef.current?.scrollIntoView({block: "start"}));
  };

  return (
    <div ref={topRef} aria-busy={loading} className="scroll-mt-20 space-y-5 md:scroll-mt-20">
      {failed && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">The {people} didn’t load. Check your connection and try again.</p>
          <button data-admin-read-action type="button" disabled={loading} onClick={list.retry} className={buttonClass}>Try again</button>
        </div>
      )}
      {rows.length > 0 ? (
        <ul className={`transition-opacity ${cards ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3" : "divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200/80 bg-white"} ${loading ? "opacity-60" : ""}`}>
          {rows.map((item, index) => {
            const part = heading?.(item);
            return (
              <Fragment key={rowKey(item)}>
                {part && (index === 0 || heading?.(rows[index - 1]) !== part) && <li className="bg-slate-50 px-4 py-2.5 sm:px-5"><h2 className="text-sm font-semibold text-slate-700">{part}</h2></li>}
                <li className="min-w-0">{children(item)}</li>
              </Fragment>
            );
          })}
        </ul>
      ) : loading ? (
        <div role="status" aria-label={`Loading ${people}`} className="animate-pulse divide-y divide-slate-100 rounded-3xl border border-slate-200/80 bg-white">
          {Array.from({length: 5}, (_, index) => (
            <div key={index} className="flex items-center gap-4 px-5 py-5">
              <span className="h-11 w-11 rounded-full bg-slate-100" />
              <span className="h-4 w-1/2 rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : !failed && !short && (
        <div className="rounded-3xl border border-slate-200/80 bg-white px-6 py-12 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-50 text-orange-600"><Icon aria-hidden="true" className="h-7 w-7" /></span>
          <h2 className="mt-4 text-lg font-semibold text-slate-900">{empty.title}</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{empty.text}</p>
        </div>
      )}
      {short && !failed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-100 p-4">
          <p className="text-sm text-slate-700">{rows.length > 0 ? "There may be more." : `Nothing found in the ${people} checked so far.`}</p>
          <button data-admin-read-action type="button" onClick={() => void list.loadMore()} className={buttonClass}>Keep looking</button>
        </div>
      )}
      {rows.length > 0 && (page > 1 || hasNext) && (
        <StorePagination
          label={`Pages of ${people}`}
          page={page}
          pageSize={PAGE_SIZE}
          visibleCount={rows.length}
          totalCount={list.hasMore ? null : list.items.length}
          hasNext={hasNext}
          disabled={loading}
          onPrevious={() => void goToPage(page - 1)}
          onNext={() => void goToPage(page + 1)}
        />
      )}
    </div>
  );
}
