const block = "rounded-2xl border border-slate-200/80 bg-white";

/** Holds the order page layout while the order loads. */
export function OrderDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading order" className="mx-auto max-w-7xl animate-pulse space-y-5">
      <div className="space-y-3">
        <div className="h-4 w-24 rounded bg-slate-200" />
        <div className="h-7 w-72 max-w-full rounded bg-slate-200" />
        <div className="h-4 w-48 rounded bg-slate-100" />
      </div>
      <div className={`h-28 ${block}`} />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className={`h-96 lg:col-span-2 ${block}`} />
        <div className="space-y-5">
          <div className={`h-44 ${block}`} />
          <div className={`h-52 ${block}`} />
        </div>
      </div>
    </div>
  );
}
