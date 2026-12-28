const block = "rounded-2xl border border-slate-200/80 bg-white";

/** Holds the add and edit product layout while it loads. */
export function ProductFormSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto max-w-6xl animate-pulse space-y-5">
      <div className="h-16 w-64 max-w-full rounded-xl bg-slate-200" />
      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div className={`h-72 ${block}`} />
          <div className={`h-80 ${block}`} />
        </div>
        <div className={`h-80 ${block}`} />
      </div>
    </div>
  );
}
