const block = "rounded-2xl border border-slate-200/80 bg-white";

export const productGridClass = "grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5";

/** Placeholder cards while a list of products loads. */
export function ProductGridSkeleton({count = 10}: {count?: number}) {
  return (
    <div role="status" aria-label="Loading" className={`animate-pulse ${productGridClass}`}>
      {Array.from({length: count}, (_, index) => (
        <div key={index} className={`overflow-hidden ${block}`}>
          <div className="aspect-square bg-slate-100" />
          <div className="space-y-2.5 p-3.5">
            <div className="h-4 w-4/5 rounded bg-slate-200" />
            <div className="h-5 w-1/3 rounded bg-slate-200" />
            <div className="h-4 w-1/2 rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Holds the products page layout while it first loads. */
export function ProductsPageSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="h-12 w-56 animate-pulse rounded-xl bg-slate-200" />
      <div className="grid animate-pulse grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({length: 4}, (_, index) => <div key={index} className={`h-20 ${block}`} />)}
      </div>
      <div className={`h-11 animate-pulse ${block}`} />
      <ProductGridSkeleton />
    </div>
  );
}
