"use client";

import {useState} from "react";
import {Star} from "lucide-react";
import {mainButton} from "@/components/customer/ui/Dialog";
import {Problem} from "@/components/customer/orders/HelpDialog";
import {useLoad} from "@/hooks/useLoad";
import {customerStoreReviewClientService} from "@/services/store/customerStoreReviewClientService";

/** Stars for the store. Each order can be rated once. */
export function StoreRating({orderId, storeName}: {orderId: string; storeName: string}) {
  const saved = useLoad(`rating-${orderId}`, async () => (await customerStoreReviewClientService.get(orderId)).review?.rating ?? 0);
  const [chosen, setChosen] = useState(0);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  /* Not worth an error message on a page about the order. */
  if (saved.data === undefined) return null;
  const rated = saved.data > 0;
  const stars = saved.data || chosen;

  const send = async () => {
    setSending(true);
    setProblem("");
    try {
      await customerStoreReviewClientService.submit(orderId, chosen);
      await saved.reload();
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Your rating wasn't sent. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const picture = (value: number) => <Star className={`h-8 w-8 ${value <= stars ? "fill-orange-600 text-orange-600" : "fill-stone-200 text-stone-200"}`} aria-hidden="true" />;
  return (
    <section aria-labelledby="store-rating" className="rounded-2xl border border-slate-200 p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id="store-rating" className="min-w-0 break-words text-lg font-bold tracking-tight sm:text-xl">{rated ? "Your rating" : `How was ${storeName}?`}</h2>
        {rated ? <p role="img" aria-label={`${saved.data} of 5 stars`} className="flex gap-1.5">{[1, 2, 3, 4, 5].map((value) => <span key={value}>{picture(value)}</span>)}</p> : (
          <div role="radiogroup" aria-labelledby="store-rating" className="-ml-1.5 flex shrink-0">
            {[1, 2, 3, 4, 5].map((value) => (
              <label key={value} className="cursor-pointer rounded-lg p-1.5 transition focus-within:ring-2 focus-within:ring-orange-600 hover:scale-110">
                <input type="radio" name="store-rating" disabled={sending} checked={value === chosen} onChange={() => setChosen(value)} className="sr-only" aria-label={`${value} ${value === 1 ? "star" : "stars"}`} />
                {picture(value)}
              </label>
            ))}
          </div>
        )}
      </div>
      {problem && <Problem>{problem}</Problem>}
      {!rated && chosen > 0 && <button type="button" disabled={sending} onClick={() => void send()} className={`${mainButton} mt-4 w-full sm:ml-auto sm:w-auto`}>{sending ? "Sending…" : "Send rating"}</button>}
    </section>
  );
}
