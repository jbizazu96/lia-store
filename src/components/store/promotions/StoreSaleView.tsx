"use client";

import {useState} from "react";
import Link from "next/link";
import {useRouter, useSearchParams} from "next/navigation";
import {ArrowLeft} from "lucide-react";
import {LoadProblem} from "@/components/admin/catalog/CatalogParts";
import {ActionButton, reviewCardClass} from "@/components/admin/review/ReviewParts";
import {SaleForm} from "@/components/store/promotions/SaleForm";
import {SaleStatusBadge} from "@/components/store/promotions/SaleParts";
import {focusRing} from "@/components/store/StoreFormFields";
import {useConfirmation} from "@/context/ConfirmationContext";
import {useStoreWorkspace} from "@/context/StoreWorkspaceContext";
import {useSuccessToast} from "@/context/SuccessToastContext";
import {useApplicationReview} from "@/hooks/useApplicationReview";
import {useStoreWording} from "@/hooks/useStoreWording";
import {endStoreSale, getStoreSaleChoices, saveStoreSale} from "@/services/store/storeSaleClientService";
import {storeSaleStatus} from "@/types/storeSale";
import {formatProductName} from "@/utils/productDisplay";
import {saleDatesText, saleNewsText, saleOfferText, startsLater, type SaleInput} from "@/utils/storeSales";

const LIST_HREF = "/store/promotions";

/** Null makes a new sale. */
export function StoreSaleView({saleId}: {saleId: string | null}) {
  const router = useRouter();
  const query = useSearchParams();
  const wording = useStoreWording();
  const {confirm} = useConfirmation();
  const {showSuccess} = useSuccessToast();
  const {entry} = useStoreWorkspace();
  const writable = entry?.access.role !== "staff" || entry.access.permissions.products === "write";
  const {application: loaded, failed, reload} = useApplicationReview(getStoreSaleChoices);
  const [ending, setEnding] = useState(false);
  const [endError, setEndError] = useState("");
  const sale = loaded?.sales.find(({id}) => id === (saleId ?? query.get("again"))) ?? null;
  const status = saleId && sale && loaded ? storeSaleStatus(sale, loaded.loadedAt) : null;
  const open = status === "live" || status === "scheduled";
  const missing = loaded && saleId && !sale;

  const save = async (input: SaleInput) => {
    const {leftOut} = await saveStoreSale(saleId, input);
    const later = startsLater(input);
    showSuccess(leftOut
      ? `Saved. ${leftOut} ${leftOut === 1 ? wording.item : wording.items} stayed in another sale.`
      : later ? "Saved. The sale starts by itself." : "Saved. Customers see it now.");
    router.push(LIST_HREF);
  };

  const end = async () => {
    if (!sale) return;
    const agreed = await confirm(status === "live"
      ? {title: "End this sale now?", message: "The usual prices come back right away.", confirmLabel: "End sale", cancelLabel: "Keep it", destructive: true}
      : {title: "Delete this sale?", message: "It has not started, so customers never see it.", confirmLabel: "Delete sale", cancelLabel: "Keep it", destructive: true});
    if (!agreed) return;
    setEnding(true);
    setEndError("");
    try {
      await endStoreSale(sale.id);
      showSuccess(status === "live" ? "The sale is over. The usual prices are back." : "Sale deleted.");
      router.replace(LIST_HREF);
    } catch (reason) {
      setEndError(reason instanceof Error ? reason.message : "This could not be saved. Please try again.");
      setEnding(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href={LIST_HREF} className={`inline-flex items-center gap-1.5 rounded-lg text-sm font-semibold text-slate-600 transition-colors hover:text-orange-700 ${focusRing}`}>
        <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Promotions
      </Link>
      {failed && !loaded && <LoadProblem message="This page didn’t load. Check your connection and try again." onRetry={() => void reload()} />}
      {!loaded && !failed && <div role="status" aria-label="Loading sale" className="animate-pulse space-y-5"><div className="h-9 w-48 rounded-lg bg-slate-200/70" /><div className="h-48 rounded-2xl bg-slate-200/70" /><div className="h-80 rounded-2xl bg-slate-200/50" /></div>}
      {(missing || (loaded && !saleId && !writable)) && (
        <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-16 text-center">
          <h1 className="text-lg font-semibold text-slate-900">{missing ? "This sale doesn’t exist" : "You can’t add sales"}</h1>
          <p className="mt-1 text-sm text-slate-500">{missing ? "It may have been deleted." : "Your account can only view them."}</p>
        </div>
      )}
      {loaded && !missing && (saleId || writable) && (
        <>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[28px]">{saleId ? sale?.name : "New sale"}</h1>
            {status && <SaleStatusBadge status={status} />}
          </div>
          {sale && status && (
            <p className="!mt-1.5 text-sm text-slate-600">{[saleOfferText(sale), saleDatesText(sale, status), saleNewsText(sale)].filter(Boolean).join(" · ")}</p>
          )}
          {writable && (!saleId || open) && <SaleForm choices={loaded} from={sale} isNew={!saleId} productId={query.get("product")} onSave={save} />}
          {sale && status && !(writable && open) && (
            <section className={reviewCardClass}>
              {status === "stopped" && <p className="mb-4 rounded-xl bg-red-50 p-3.5 text-sm text-red-900">LIA turned this sale off, and the usual prices are back. Contact LIA support if you have a question.</p>}
              <h2 className="text-base font-semibold text-slate-900">{sale.productIds.length} {sale.productIds.length === 1 ? wording.item : wording.items}</h2>
              <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-sm text-slate-700 sm:grid-cols-2">
                {loaded.products.filter(({id}) => sale.productIds.includes(id)).map((product) => <li key={product.id} className="truncate">{formatProductName(product.name)}</li>)}
              </ul>
              {writable && status === "ended" && <Link href={`${LIST_HREF}/new?again=${sale.id}`} className={`mt-5 inline-flex h-11 items-center rounded-xl bg-orange-600 px-5 text-sm font-semibold text-white hover:bg-orange-700 ${focusRing}`}>Use it again</Link>}
            </section>
          )}
          {writable && open && (
            <section aria-labelledby="end-heading" className={reviewCardClass}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 id="end-heading" className="text-base font-semibold text-slate-900">{status === "live" ? "End this sale" : "Delete this sale"}</h2>
                  <p className="mt-0.5 text-sm text-slate-500">{status === "live" ? "The usual prices come back right away." : "It has not started yet."}</p>
                </div>
                <div className="shrink-0 lg:w-40"><ActionButton label={status === "live" ? "End sale now" : "Delete sale"} tone="danger" busy={ending} disabled={false} onClick={() => void end()} /></div>
              </div>
              {endError && <p role="alert" className="mt-4 text-sm font-medium text-red-700">{endError}</p>}
            </section>
          )}
        </>
      )}
    </div>
  );
}
