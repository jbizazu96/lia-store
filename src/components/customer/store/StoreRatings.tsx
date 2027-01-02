import {Star} from "lucide-react";

/** What customers gave the store. Only someone whose order arrived can rate it. */
export function StoreRatings({rating = 0, count}: {rating?: number; count: number}) {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 p-5">
      {count > 0 ? (
        <>
          <p className="text-4xl font-bold tabular-nums tracking-tight">{rating.toFixed(1)}</p>
          <div>
            <p role="img" aria-label={`${rating.toFixed(1)} of 5 stars`} className="flex gap-0.5">
              {[1, 2, 3, 4, 5].map((star) => <Star key={star} aria-hidden="true" className={`h-5 w-5 ${star <= Math.round(rating) ? "fill-slate-900 text-slate-900" : "text-slate-300"}`} />)}
            </p>
            <p className="mt-1 text-sm text-slate-600">{count} {count === 1 ? "rating" : "ratings"} from customers whose order arrived</p>
          </div>
        </>
      ) : <p className="text-[15px] text-slate-600">No ratings yet. Customers can rate the store once their order arrives.</p>}
    </div>
  );
}
